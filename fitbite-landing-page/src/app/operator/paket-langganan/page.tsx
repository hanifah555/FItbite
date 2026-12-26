"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crown,
  Leaf,
  MoreHorizontal,
  Package,
  Pause,
  Plus,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import OperatorSidebar from "../_components/OperatorSidebar";
import OperatorIdentityBadge from "../_components/OperatorIdentityBadge";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import "../operator.scss";
import "./paket-langganan.scss";

type PackageCategory = "Premium" | "Regular" | "Custom";
type SubscriptionStatus = "Menunggu Pembayaran" | "Aktif" | "Segera Berakhir" | "Tidak Aktif" | "Dijeda";
type Subscription = {
  id: string;
  customerId: string;
  user: string;
  email: string;
  name: string;
  category: PackageCategory;
  menus: string[];
  portions: number;
  duration: number;
  status: SubscriptionStatus;
};
type CategoryFilter = "Semua Paket" | "Premium" | "Regular";

const pageSize = 5;

export default function OperatorPackagesPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [category, setCategory] = useState<CategoryFilter>("Semua Paket");
  const [statusFilter, setStatusFilter] = useState("Semua Status");
  const [typeFilter, setTypeFilter] = useState("Semua Jenis");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedPackage, setSelectedPackage] = useState<Subscription | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [notification, setNotification] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSubscriptions() {
      const { data: subscriptionRows, error: subscriptionsError } = await supabase
        .from("subscriptions")
        .select("id, customer_id, plan_name, category, portions, duration_days, status")
        .order("created_at", { ascending: false });
      if (subscriptionsError) {
        reportBackendError("Daftar langganan gagal dimuat", subscriptionsError);
        return;
      }

      const customerIds = Array.from(new Set((subscriptionRows ?? []).map((row) => row.customer_id)));
      const subscriptionIds = (subscriptionRows ?? []).map((row) => row.id);
      const [profilesResult, itemsResult] = await Promise.all([
        customerIds.length > 0
          ? supabase.from("profiles").select("id, full_name, email").in("id", customerIds)
          : Promise.resolve({ data: [], error: null }),
        subscriptionIds.length > 0
          ? supabase.from("subscription_items").select("subscription_id, menu_name").in("subscription_id", subscriptionIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (profilesResult.error || itemsResult.error) {
        reportBackendError("Informasi pelanggan langganan gagal dimuat", profilesResult.error ?? itemsResult.error);
        return;
      }
      if (!active) return;

      const profilesById = new Map((profilesResult.data ?? []).map((profile) => [profile.id, profile]));
      const menusBySubscription = new Map<string, string[]>();
      for (const item of itemsResult.data ?? []) {
        menusBySubscription.set(item.subscription_id, [
          ...(menusBySubscription.get(item.subscription_id) ?? []),
          item.menu_name,
        ]);
      }
      setSubscriptions((subscriptionRows ?? []).map((row) => {
        const customer = profilesById.get(row.customer_id);
        return {
          id: row.id,
          customerId: row.customer_id,
          user: customer?.full_name || "Pengguna FitBite",
          email: customer?.email || "",
          name: row.plan_name,
          category: row.category,
          menus: menusBySubscription.get(row.id) ?? [],
          portions: row.portions,
          duration: row.duration_days,
          status: row.status,
        };
      }));
    }

    void loadSubscriptions();
    const channel = supabase
      .channel("operator-live-subscriptions")
      .on("postgres_changes", { event: "*", schema: "public", table: "subscriptions" }, () => {
        void loadSubscriptions();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "subscription_items" }, () => {
        void loadSubscriptions();
      })
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const filteredSubscriptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id");
    return subscriptions.filter((item) => {
      const matchesCategory = category === "Semua Paket" || item.category === category;
      const matchesStatus = statusFilter === "Semua Status" || item.status === statusFilter;
      const matchesType = typeFilter === "Semua Jenis" || item.category === typeFilter;
      const matchesQuery = !normalizedQuery
        || `${item.user} ${item.email} ${item.name}`.toLocaleLowerCase("id").includes(normalizedQuery);
      return matchesCategory && matchesStatus && matchesType && matchesQuery;
    });
  }, [category, query, statusFilter, subscriptions, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSubscriptions.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleSubscriptions = filteredSubscriptions.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const counts = {
    total: subscriptions.length,
    active: subscriptions.filter((item) => item.status === "Aktif").length,
    inactive: subscriptions.filter((item) => item.status === "Tidak Aktif").length,
    custom: subscriptions.filter((item) => item.category === "Custom").length,
    premium: subscriptions.filter((item) => item.category === "Premium").length,
    regular: subscriptions.filter((item) => item.category === "Regular").length,
    expiring: subscriptions.filter((item) => item.status === "Segera Berakhir").length,
  };
  const now = new Date();
  const dateLabel = `1 – ${new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()} ${new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now)}`;

  function applyCategory(nextCategory: CategoryFilter) {
    setCategory(nextCategory);
    setPage(1);
  }

  function openCreateModal() {
    setIsCreateOpen(true);
    setNotification("");
  }

  async function createCustomPackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const user = String(formData.get("user") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    const menuText = String(formData.get("menus") ?? "").trim();
    const portions = Number(formData.get("portions"));
    const duration = Number(formData.get("duration"));

    const menus = menuText.split(",").map((menu) => menu.trim()).filter(Boolean);
    const { data: subscriptionId, error } = await supabase.rpc("create_operator_custom_subscription", {
      p_customer_email: email,
      p_plan_name: name,
      p_menu_names: menus,
      p_portions: portions,
      p_duration_days: duration,
    });
    if (error || !subscriptionId) {
      reportBackendError("Paket kustom gagal dibuat", error);
      setNotification("Paket tidak dapat dibuat. Pastikan akun email aktif sudah terdaftar.");
      return;
    }

    const newSubscription: Subscription = {
      id: subscriptionId,
      customerId: "",
      user,
      email,
      name,
      category: "Custom",
      menus,
      portions,
      duration,
      status: "Menunggu Pembayaran",
    };

    setSubscriptions((currentSubscriptions) => [newSubscription, ...currentSubscriptions]);
    setCategory("Semua Paket");
    setStatusFilter("Semua Status");
    setTypeFilter("Semua Jenis");
    setQuery("");
    setPage(1);
    setIsCreateOpen(false);
    setNotification(`Paket kustom untuk ${user} tersimpan dan menunggu pembayaran.`);
  }

  function changeSelectFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  return (
    <main className="operator-page operator-packages-page">
      <OperatorSidebar active="packages" />
      <section className="operator-main operator-packages-main">
        <header className="operator-header operator-packages-header">
          <div className="operator-welcome">
            <h1>Paket Langganan</h1>
            <p>Pantau dan kelola paket langganan yang dipilih oleh pengguna.</p>
          </div>
          <div className="operator-header-actions">
            <div className="operator-date-pill"><CalendarDays size={17} /> {dateLabel}</div>
            <div className="operator-notification-wrap">
              <button
                type="button"
                className="operator-icon-button"
                aria-label="Notifikasi"
                aria-expanded={showNotifications}
                onClick={() => setShowNotifications(!showNotifications)}
              >
                <Bell size={20} /><span className="operator-notification-count">{counts.expiring}</span>
              </button>
              {showNotifications && (
                <div className="operator-notification-popover" role="status">
                  <strong>Pengingat langganan</strong>
                  <span>{counts.expiring} paket akan segera berakhir.</span>
                </div>
              )}
            </div>
            <OperatorIdentityBadge className="operator-packages-profile" copyClassName="operator-packages-profile-copy" />
          </div>
        </header>

        <div className="operator-packages-content">
          <section className="operator-package-stats" aria-label="Ringkasan paket langganan">
            <article className="operator-package-stat"><span className="operator-package-stat-icon"><Package size={23} /></span><div><p>Total Paket</p><strong>{counts.total.toLocaleString("id-ID")} <small>↑ 8.1%</small></strong></div><i /></article>
            <article className="operator-package-stat"><span className="operator-package-stat-icon"><Users size={23} /></span><div><p>Paket Aktif</p><strong>{counts.active.toLocaleString("id-ID")} <small>↑ 7.3%</small></strong></div><i /></article>
            <article className="operator-package-stat"><span className="operator-package-stat-icon"><Pause size={23} /></span><div><p>Paket Nonaktif</p><strong>{counts.inactive.toLocaleString("id-ID")} <small>↑ 2.4%</small></strong></div><i /></article>
            <article className="operator-package-stat"><span className="operator-package-stat-icon custom"><Star size={23} /></span><div><p>Paket Kustom</p><strong>{counts.custom.toLocaleString("id-ID")} <small>↑ 5.6%</small></strong></div><i /></article>
          </section>

          <section className="operator-packages-layout">
            <article className="operator-package-directory">
              <div className="operator-package-title-row">
                <h2><Package size={21} /> Daftar Paket Langganan</h2>
                <button className="operator-create-package-button" type="button" onClick={openCreateModal}><Plus size={17} /> Buat Paket Kustom <ChevronDown size={14} /></button>
              </div>
              <div className="operator-package-toolbar">
                <div className="operator-package-tabs" role="tablist" aria-label="Filter kategori paket">
                  {([
                    ["Semua Paket", counts.total],
                    ["Premium", counts.premium],
                    ["Regular", counts.regular],
                  ] as const).map(([label, count]) => (
                    <button className={`operator-package-tab${category === label ? " active" : ""}`} type="button" role="tab" aria-selected={category === label} key={label} onClick={() => applyCategory(label)}>
                      {label === "Premium" ? "Paket Premium" : label === "Regular" ? "Paket Regular" : label}<span>{count.toLocaleString("id-ID")}</span>
                    </button>
                  ))}
                </div>
                <div className="operator-package-filter-row">
                  <label className="operator-package-search"><Search size={16} /><span className="operator-package-visually-hidden">Cari nama paket atau pengguna</span><input type="search" placeholder="Cari nama paket, pengguna..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
                  <label className="operator-package-select"><span className="operator-package-visually-hidden">Filter status</span><select value={statusFilter} onChange={(event) => changeSelectFilter(setStatusFilter, event.target.value)}><option>Semua Status</option><option>Aktif</option><option>Segera Berakhir</option><option>Tidak Aktif</option></select><ChevronDown size={14} /></label>
                  <label className="operator-package-select"><span className="operator-package-visually-hidden">Filter jenis paket</span><select value={typeFilter} onChange={(event) => changeSelectFilter(setTypeFilter, event.target.value)}><option>Semua Jenis</option><option>Premium</option><option>Regular</option><option>Custom</option></select><ChevronDown size={14} /></label>
                </div>
              </div>

              <div className="operator-package-table-wrap">
                <table className="operator-package-table">
                  <thead><tr><th>Nama Pengguna</th><th>Paket Langganan</th><th>Menu Pilihan</th><th>Jumlah Porsi</th><th>Durasi</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {visibleSubscriptions.map((item) => (
                      <tr key={item.id}>
                        <td><div className="operator-package-user"><span>{item.user.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><strong>{item.user}</strong><small>{item.email}</small></div></div></td>
                        <td><span className="operator-package-name">{item.name}</span></td>
                        <td><div className="operator-package-menu-chips">{item.menus.slice(0, 2).map((menu) => <span key={menu}>{menu}</span>)}{item.menus.length > 2 && <span className="more">+{item.menus.length - 2}</span>}</div></td>
                        <td>{item.portions} porsi</td>
                        <td>{item.duration} hari</td>
                        <td><span className={`operator-package-status ${item.status === "Aktif" ? "active" : item.status === "Tidak Aktif" ? "inactive" : "expiring"}`}>{item.status === "Segera Berakhir" && <Clock3 size={12} />}{item.status}</span></td>
                        <td><button className="operator-package-view-button" type="button" onClick={() => setSelectedPackage(item)}>Lihat <ChevronDown size={13} /></button></td>
                      </tr>
                    ))}
                    {visibleSubscriptions.length === 0 && <tr><td className="operator-package-empty" colSpan={7}>Paket tidak ditemukan. Coba ubah pencarian atau filter.</td></tr>}
                  </tbody>
                </table>
              </div>

              <footer className="operator-package-pagination">
                <p>Menampilkan {filteredSubscriptions.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filteredSubscriptions.length)} dari {filteredSubscriptions.length} paket</p>
                <nav aria-label="Halaman daftar paket">
                  <button type="button" aria-label="Halaman sebelumnya" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15} /></button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => <button className={currentPage === pageNumber ? "active" : ""} type="button" key={pageNumber} aria-label={`Halaman ${pageNumber}`} aria-current={currentPage === pageNumber ? "page" : undefined} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}
                  <button type="button" aria-label="Halaman berikutnya" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15} /></button>
                </nav>
              </footer>
              {notification && <p className="operator-package-feedback" role="status"><Check size={15} />{notification}</p>}
            </article>

            <aside className="operator-package-aside">
              <article className="operator-popular-card">
                <div className="operator-package-aside-heading"><h2><Crown size={19} /> Detail Paket Populer</h2><button type="button" onClick={() => setSelectedPackage(subscriptions.find((item) => item.name === "Paket Sehat Plus") ?? subscriptions[0])}>Lihat Detail <ArrowRight size={13} /></button></div>
                <div className="operator-popular-summary">
                  <Image src="/images/subscription-meal-monthly.png" alt="Menu sehat paket langganan" width={240} height={180} />
                  <div><h3>Paket Sehat Plus</h3><span><Star size={11} fill="currentColor" /> Paling Populer</span><p>Dipilih oleh 612 pengguna</p></div>
                </div>
                <div className="operator-popular-menus"><strong>Menu Utama:</strong><span><Check size={14} /> Nasi Ayam Lada Hitam</span><span><Check size={14} /> Sayur Brokoli</span><span><Check size={14} /> Buah Segar</span></div>
                <button type="button" className="operator-popular-stat-button" onClick={() => { applyCategory("Premium"); setStatusFilter("Semua Status"); setTypeFilter("Semua Jenis"); setQuery(""); }}>Lihat Statistik Paket <ArrowRight size={14} /></button>
              </article>

              <article className="operator-reminder-card">
                <div className="operator-package-aside-heading"><h2><Bell size={19} /> Notifikasi &amp; Pengingat</h2><button type="button" onClick={() => setShowNotifications(!showNotifications)}>Lihat Semua <ArrowRight size={13} /></button></div>
                <div className="operator-reminder-row"><span className="operator-reminder-icon soon"><Clock3 size={17} /></span><p>{counts.expiring} paket akan berakhir dalam 7 hari</p><button type="button" onClick={() => setNotification("Pengingat paket segera berakhir siap dikirim.")}>Kirim Notifikasi</button></div>
                <div className="operator-reminder-row"><span className="operator-reminder-icon expired"><X size={17} /></span><p>{counts.inactive} paket tidak aktif dan perlu ditinjau</p><button type="button" onClick={() => { setStatusFilter("Tidak Aktif"); setPage(1); }}>Tinjau</button></div>
                {showNotifications && <p className="operator-reminder-feedback" role="status">Daftar pengingat diperbarui berdasarkan status paket saat ini.</p>}
              </article>
            </aside>
          </section>
          <p className="operator-package-demo-note">Daftar paket berisi data contoh untuk pratinjau UI.</p>
        </div>
      </section>

      {isCreateOpen && (
        <div className="operator-package-modal-layer">
          <button type="button" className="operator-package-modal-backdrop" aria-label="Tutup form paket kustom" onClick={() => setIsCreateOpen(false)} />
          <section className="operator-package-modal" role="dialog" aria-modal="true" aria-labelledby="operator-create-package-title">
            <header><div><span className="operator-package-modal-icon"><Package size={20} /></span><div><h2 id="operator-create-package-title">Buat Paket Kustom</h2><p>Tambahkan paket langganan untuk pengguna.</p></div></div><button type="button" aria-label="Tutup form paket kustom" onClick={() => setIsCreateOpen(false)}><X size={19} /></button></header>
            <form onSubmit={createCustomPackage}>
              <label>Nama pengguna<input name="user" required placeholder="Nama pengguna" /></label>
              <label>Email pengguna<input name="email" type="email" required placeholder="nama@fitbite.id" /></label>
              <label>Nama paket<input name="name" required placeholder="Contoh: Paket Sehat Plus" /></label>
              <label>Menu pilihan <small>Pisahkan dengan koma</small><input name="menus" required placeholder="Nasi ayam, sayur, buah" /></label>
              <div className="operator-package-modal-fields"><label>Jumlah porsi<input name="portions" type="number" min="1" defaultValue="15" required /></label><label>Durasi (hari)<input name="duration" type="number" min="1" defaultValue="30" required /></label></div>
              <button className="operator-package-submit" type="submit">Simpan Paket</button>
            </form>
          </section>
        </div>
      )}

      {selectedPackage && (
        <div className="operator-package-modal-layer">
          <button type="button" className="operator-package-modal-backdrop" aria-label="Tutup detail paket" onClick={() => setSelectedPackage(null)} />
          <section className="operator-package-modal operator-package-detail-modal" role="dialog" aria-modal="true" aria-labelledby="operator-package-detail-title">
            <header><div><span className="operator-package-modal-icon"><Leaf size={20} /></span><div><h2 id="operator-package-detail-title">{selectedPackage.name}</h2><p>Detail langganan pengguna</p></div></div><button type="button" aria-label="Tutup detail paket" onClick={() => setSelectedPackage(null)}><X size={19} /></button></header>
            <dl><div><dt>Pengguna</dt><dd>{selectedPackage.user}</dd></div><div><dt>Email</dt><dd>{selectedPackage.email}</dd></div><div><dt>Jenis paket</dt><dd>{selectedPackage.category}</dd></div><div><dt>Menu pilihan</dt><dd>{selectedPackage.menus.join(", ")}</dd></div><div><dt>Jumlah porsi</dt><dd>{selectedPackage.portions} porsi</dd></div><div><dt>Durasi</dt><dd>{selectedPackage.duration} hari</dd></div><div><dt>Status</dt><dd>{selectedPackage.status}</dd></div></dl>
            <button type="button" className="operator-package-submit" onClick={() => setSelectedPackage(null)}>Tutup</button>
          </section>
        </div>
      )}
    </main>
  );
}
