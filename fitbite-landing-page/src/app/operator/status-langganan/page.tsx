"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Heart,
  Search,
  Users,
  X,
} from "lucide-react";
import OperatorSidebar from "../_components/OperatorSidebar";
import OperatorIdentityBadge from "../_components/OperatorIdentityBadge";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import "../operator.scss";
import "./status-langganan.scss";

type SubscriptionStatus = "Menunggu Pembayaran" | "Aktif" | "Segera Berakhir" | "Tidak Aktif" | "Dijeda";
type PaymentMethod = "bank_transfer" | "cash";
type PaymentStatus = "Menunggu Pembayaran" | "Menunggu Verifikasi" | "Lunas" | "Ditolak";
type CustomerSubscription = {
  id: string;
  customerId: string;
  name: string;
  email: string;
  plan: string;
  planDetail?: string;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentProofPath: string | null;
};
type StatusFilter = "Semua Langganan" | SubscriptionStatus;

const pageSize = 5;

export default function OperatorSubscriptionStatusPage() {
  const [subscriptions, setSubscriptions] = useState<CustomerSubscription[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("Semua Langganan");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedSubscription, setSelectedSubscription] = useState<CustomerSubscription | null>(null);
  const [notification, setNotification] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [signedProofUrl, setSignedProofUrl] = useState<string | null>(null);
  const [isPaymentActionPending, setIsPaymentActionPending] = useState(false);
  const [paymentReviewNote, setPaymentReviewNote] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSubscriptions() {
      const { data: subscriptionRows, error: subscriptionsError } = await supabase
        .from("subscriptions")
        .select("id, customer_id, plan_name, status, starts_on, ends_on, payment_method, payment_status, payment_proof_path")
        .order("created_at", { ascending: false });
      if (subscriptionsError) {
        reportBackendError("Status langganan gagal dimuat", subscriptionsError);
        return;
      }

      const customerIds = Array.from(new Set((subscriptionRows ?? []).map((row) => row.customer_id)));
      const { data: profiles, error: profilesError } = customerIds.length > 0
        ? await supabase.from("profiles").select("id, full_name, email").in("id", customerIds)
        : { data: [], error: null };
      if (profilesError) {
        reportBackendError("Informasi pelanggan langganan gagal dimuat", profilesError);
        return;
      }
      if (!active) return;

      const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
      const formatDate = (date: string) => new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date(`${date}T12:00:00`));

      setSubscriptions((subscriptionRows ?? []).map((row) => {
        const customer = profilesById.get(row.customer_id);
        return {
          id: row.id,
          customerId: row.customer_id,
          name: customer?.full_name || "Pengguna FitBite",
          email: customer?.email || "",
          plan: row.plan_name,
          startDate: formatDate(row.starts_on),
          endDate: formatDate(row.ends_on),
          status: row.status,
          paymentMethod: row.payment_method === "cash" ? "cash" : "bank_transfer",
          paymentStatus: row.payment_status === "Menunggu Verifikasi"
            || row.payment_status === "Lunas"
            || row.payment_status === "Ditolak"
            ? row.payment_status
            : "Menunggu Pembayaran",
          paymentProofPath: row.payment_proof_path,
        };
      }));
    }

    void loadSubscriptions();
    const channel = supabase
      .channel("operator-subscription-status")
      .on("postgres_changes", { event: "*", schema: "public", table: "subscriptions" }, () => {
        void loadSubscriptions();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        void loadSubscriptions();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime langganan gagal", new Error(status));
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const proofPath = selectedSubscription?.paymentProofPath;
    setSignedProofUrl(null);
    if (!proofPath) return () => { active = false; };

    async function createProofUrl() {
      if (!proofPath) return;
      const { data, error } = await supabase.storage
        .from("subscription-payment-proofs")
        .createSignedUrl(proofPath, 300);
      if (!active) return;
      if (error) {
        reportBackendError("Foto bukti pembayaran gagal dibuka", error);
        setNotification("Bukti pembayaran belum dapat dibuka.");
        return;
      }
      setSignedProofUrl(data.signedUrl);
    }

    void createProofUrl();
    return () => { active = false; };
  }, [selectedSubscription?.paymentProofPath]);

  const filteredSubscriptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id");
    return subscriptions.filter((item) => {
      const matchesStatus = statusFilter === "Semua Langganan" || item.status === statusFilter;
      const matchesQuery = !normalizedQuery
        || `${item.name} ${item.email} ${item.plan}`.toLocaleLowerCase("id").includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [query, statusFilter, subscriptions]);

  const counts = {
    active: subscriptions.filter((item) => item.status === "Aktif").length,
    expiring: subscriptions.filter((item) => item.status === "Segera Berakhir").length,
    inactive: subscriptions.filter((item) => item.status === "Tidak Aktif").length,
    total: subscriptions.length,
  };
  const totalPages = Math.max(1, Math.ceil(filteredSubscriptions.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleSubscriptions = filteredSubscriptions.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const allVisibleSelected = visibleSubscriptions.length > 0
    && visibleSubscriptions.every((item) => selectedIds.includes(item.id));
  const activePercentage = counts.total ? Math.round((counts.active / counts.total) * 1000) / 10 : 0;
  const expiringPercentage = counts.total ? Math.round((counts.expiring / counts.total) * 1000) / 10 : 0;
  const now = new Date();
  const dateLabel = `1 – ${new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()} ${new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now)}`;

  function chooseStatus(status: StatusFilter) {
    setStatusFilter(status);
    setPage(1);
    setSelectedIds([]);
  }

  function toggleSubscriptionSelection(id: string) {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current, id]);
  }

  function toggleAllVisible() {
    const visibleIds = visibleSubscriptions.map((item) => item.id);
    setSelectedIds((current) => allVisibleSelected
      ? current.filter((id) => !visibleIds.includes(id))
      : Array.from(new Set([...current, ...visibleIds])));
  }

  async function uploadCashReceipt(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || !selectedSubscription) return;
    if (selectedSubscription.paymentMethod !== "cash") {
      setNotification("Operator dapat mengunggah bukti untuk pembayaran tunai saja.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotification("Pilih foto JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.");
      return;
    }
    if (isPaymentActionPending) return;

    setIsPaymentActionPending(true);
    const path = `${selectedSubscription.customerId}/${selectedSubscription.id}/${window.crypto.randomUUID()}.${file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp"}`;
    try {
      const { error: uploadError } = await supabase.storage
        .from("subscription-payment-proofs")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;

      const { error: proofError } = await supabase.rpc("submit_subscription_payment_proof", {
        p_subscription_id: selectedSubscription.id,
        p_proof_path: path,
      });
      if (proofError) {
        const { error: cleanupError } = await supabase.storage.from("subscription-payment-proofs").remove([path]);
        if (cleanupError) reportBackendError("Foto struk sementara gagal dibersihkan", cleanupError);
        throw proofError;
      }

      const updatedSubscription = {
        ...selectedSubscription,
        paymentProofPath: path,
        paymentStatus: "Menunggu Verifikasi" as const,
      };
      setSelectedSubscription(updatedSubscription);
      setSubscriptions((current) => current.map((item) => item.id === updatedSubscription.id ? updatedSubscription : item));
      setNotification("Foto struk tersimpan. Periksa bukti lalu setujui pembayaran.");
    } catch (error) {
      reportBackendError("Foto struk gagal diunggah", error);
      setNotification("Foto struk belum tersimpan. Periksa migrasi pembayaran dan coba lagi.");
    } finally {
      setIsPaymentActionPending(false);
    }
  }

  async function reviewPayment(approved: boolean) {
    if (!selectedSubscription || isPaymentActionPending) return;
    if (!approved && !paymentReviewNote.trim()) {
      setNotification("Tambahkan alasan sebelum menolak bukti pembayaran.");
      return;
    }
    setIsPaymentActionPending(true);
    try {
      const { error } = await supabase.rpc("review_subscription_payment", {
        p_subscription_id: selectedSubscription.id,
        p_approved: approved,
        p_review_note: paymentReviewNote.trim(),
      });
      if (error) {
        reportBackendError("Verifikasi pembayaran gagal", error);
        setNotification("Pembayaran belum diperbarui. Periksa migrasi dan coba lagi.");
        return;
      }

      const updatedSubscription = {
        ...selectedSubscription,
        paymentStatus: approved ? "Lunas" as const : "Ditolak" as const,
        status: approved ? "Aktif" as const : selectedSubscription.status,
      };
      setSelectedSubscription(updatedSubscription);
      setSubscriptions((current) => current.map((item) => item.id === updatedSubscription.id ? updatedSubscription : item));
      setPaymentReviewNote("");
      setNotification(approved ? "Pembayaran disetujui dan langganan diaktifkan." : "Bukti pembayaran ditolak. Karyawan dapat mengunggah ulang.");
    } catch (error) {
      reportBackendError("Verifikasi pembayaran gagal", error);
      setNotification("Pembayaran belum diperbarui. Coba lagi.");
    } finally {
      setIsPaymentActionPending(false);
    }
  }

  async function sendReminder() {
    const targetSubscriptions = subscriptions.filter((subscription) =>
      selectedIds.length > 0
        ? selectedIds.includes(subscription.id)
        : subscription.status === "Segera Berakhir",
    );
    if (targetSubscriptions.length === 0) {
      setNotification("Tidak ada langganan yang perlu diingatkan.");
      return;
    }

    const { error } = await supabase.from("notifications").insert(targetSubscriptions.map((subscription) => ({
      user_id: subscription.customerId,
      title: "Pengingat langganan FitBite",
      body: `Langganan ${subscription.plan} Anda akan segera berakhir.`,
      category: "subscription",
    })));
    if (error) {
      reportBackendError("Pengingat langganan gagal dikirim", error);
      setNotification("Notifikasi belum terkirim. Coba lagi.");
      return;
    }

    setNotification(`Notifikasi dalam aplikasi dikirim ke ${targetSubscriptions.length} pelanggan.`);
    setSelectedIds([]);
  }

  function reviewInactiveSubscriptions() {
    chooseStatus("Tidak Aktif");
    setNotification("Menampilkan pelanggan dengan langganan yang sudah berakhir.");
  }

  return (
    <main className="operator-page operator-status-page">
      <OperatorSidebar active="status" />
      <section className="operator-main operator-status-main">
        <header className="operator-header operator-status-header">
          <div className="operator-welcome">
            <h1>Status Langganan</h1>
            <p>Pantau status langganan pengguna dan kirim pengingat otomatis.</p>
          </div>
          <div className="operator-header-actions">
            <div className="operator-date-pill"><CalendarDays size={17} /> {dateLabel}</div>
            <div className="operator-notification-wrap">
              <button type="button" className="operator-icon-button" aria-label="Notifikasi" aria-expanded={showNotifications} onClick={() => setShowNotifications(!showNotifications)}>
                <Bell size={20} /><span className="operator-notification-count">{counts.expiring}</span>
              </button>
              {showNotifications && <div className="operator-notification-popover" role="status"><strong>Pengingat langganan</strong><span>{counts.expiring} langganan akan segera berakhir.</span></div>}
            </div>
            <OperatorIdentityBadge className="operator-status-profile" copyClassName="operator-status-profile-copy" />
          </div>
        </header>

        <div className="operator-status-content">
          <section className="operator-status-stats" aria-label="Ringkasan status langganan">
            <article className="operator-status-stat"><span className="operator-status-stat-icon"><CheckCircle2 size={24} /></span><div><p>Langganan Aktif</p><strong>{counts.active.toLocaleString("id-ID")}</strong></div><i /></article>
            <article className="operator-status-stat"><span className="operator-status-stat-icon expiring"><Clock3 size={24} /></span><div><p>Segera Berakhir <small>(dalam 7 hari)</small></p><strong>{counts.expiring.toLocaleString("id-ID")}</strong></div><i /></article>
            <article className="operator-status-stat"><span className="operator-status-stat-icon inactive"><X size={24} /></span><div><p>Sudah Berakhir</p><strong>{counts.inactive.toLocaleString("id-ID")}</strong></div><i /></article>
            <article className="operator-status-stat"><span className="operator-status-stat-icon"><Users size={24} /></span><div><p>Total Pelanggan</p><strong>{counts.total.toLocaleString("id-ID")}</strong></div><i /></article>
          </section>

          <section className="operator-status-layout">
            <article className="operator-status-directory">
              <div className="operator-status-toolbar">
                <div className="operator-status-tabs" role="tablist" aria-label="Filter status langganan">
                  {([
                    ["Semua Langganan", counts.total],
                    ["Menunggu Pembayaran", subscriptions.filter((item) => item.status === "Menunggu Pembayaran").length],
                    ["Aktif", counts.active],
                    ["Segera Berakhir", counts.expiring],
                    ["Tidak Aktif", counts.inactive],
                  ] as const).map(([status, count]) => (
                    <button className={`operator-status-tab${statusFilter === status ? " active" : ""}`} type="button" role="tab" aria-selected={statusFilter === status} key={status} onClick={() => chooseStatus(status)}>
                      {status}<span>{count.toLocaleString("id-ID")}</span>
                    </button>
                  ))}
                </div>
                <div className="operator-status-controls">
                  {selectedIds.length > 0 && <button className="operator-status-bulk-button" type="button" onClick={sendReminder}><Bell size={14} /> Kirim Pengingat ({selectedIds.length})</button>}
                  <label className="operator-status-search"><Search size={16} /><span className="operator-status-visually-hidden">Cari nama pengguna</span><input type="search" placeholder="Cari nama pengguna..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); setSelectedIds([]); }} /></label>
                  <label className="operator-status-filter"><span className="operator-status-visually-hidden">Filter status</span><select value={statusFilter} onChange={(event) => chooseStatus(event.target.value as StatusFilter)}><option>Semua Langganan</option><option>Menunggu Pembayaran</option><option>Aktif</option><option>Segera Berakhir</option><option>Tidak Aktif</option><option>Dijeda</option></select><ChevronDown size={14} /></label>
                </div>
              </div>

              <div className="operator-status-table-wrap">
                <table className="operator-status-table">
                  <thead><tr><th><input type="checkbox" aria-label="Pilih semua pelanggan di halaman ini" checked={allVisibleSelected} onChange={toggleAllVisible} /></th><th>Nama Pengguna</th><th>Paket Langganan</th><th>Tanggal Mulai</th><th>Tanggal Berakhir</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {visibleSubscriptions.map((item) => (
                      <tr key={item.id}>
                        <td><input type="checkbox" aria-label={`Pilih ${item.name}`} checked={selectedIds.includes(item.id)} onChange={() => toggleSubscriptionSelection(item.id)} /></td>
                        <td><div className="operator-status-customer"><span>{item.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><strong>{item.name}</strong><small>{item.email}</small></div></div></td>
                        <td><div className="operator-status-plan"><strong>{item.plan}</strong>{item.planDetail && <small>{item.planDetail}</small>}</div></td>
                        <td>{item.startDate}</td>
                        <td>{item.endDate}</td>
                        <td>
                          <span className={`operator-status-pill ${item.status === "Aktif" ? "active" : item.status === "Tidak Aktif" ? "inactive" : "expiring"}`}>{item.status === "Aktif" ? <i /> : item.status === "Tidak Aktif" ? <X size={12} /> : <Clock3 size={12} />}{item.status}</span>
                          <small className="operator-status-payment-note">{item.paymentMethod === "cash" ? "Tunai" : "Transfer"} · {item.paymentStatus}</small>
                        </td>
                        <td><button className="operator-status-detail-button" type="button" onClick={() => setSelectedSubscription(item)}>Lihat Detail <ChevronDown size={13} /></button></td>
                      </tr>
                    ))}
                    {visibleSubscriptions.length === 0 && <tr><td className="operator-status-empty" colSpan={7}>Pelanggan tidak ditemukan. Coba ubah pencarian atau filter.</td></tr>}
                  </tbody>
                </table>
              </div>

              <footer className="operator-status-pagination">
                <p>Menampilkan {filteredSubscriptions.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filteredSubscriptions.length)} dari {filteredSubscriptions.length} pelanggan</p>
                <nav aria-label="Halaman daftar langganan">
                  <button type="button" aria-label="Halaman sebelumnya" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={15} /></button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => <button className={currentPage === pageNumber ? "active" : ""} type="button" key={pageNumber} aria-label={`Halaman ${pageNumber}`} aria-current={currentPage === pageNumber ? "page" : undefined} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}
                  <button type="button" aria-label="Halaman berikutnya" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}><ChevronRight size={15} /></button>
                </nav>
              </footer>
              {notification && <p className="operator-status-feedback" role="status"><Check size={14} />{notification}</p>}
            </article>

            <aside className="operator-status-aside">
              <article className="operator-status-reminders">
                <div className="operator-status-aside-heading"><h2><Bell size={18} /> Pengingat Langganan</h2><button type="button" onClick={() => setShowNotifications(!showNotifications)}>Lihat Semua <ArrowRight size={13} /></button></div>
                <div className="operator-status-reminder-row warning"><span><Clock3 size={17} /></span><p><strong>{counts.expiring} langganan</strong> akan berakhir dalam 7 hari ke depan</p><button type="button" onClick={sendReminder}>Kirim Notifikasi</button></div>
                <div className="operator-status-reminder-row danger"><span><X size={18} /></span><p><strong>{counts.inactive} langganan</strong> sudah berakhir dan perlu ditinjau</p><button type="button" onClick={reviewInactiveSubscriptions}>Tinjau</button></div>
                {showNotifications && <p className="operator-status-aside-feedback">Pengingat sudah diperbarui berdasarkan status langganan.</p>}
              </article>

              <article className="operator-status-summary">
                <h2><CalendarDays size={17} /> Ringkasan Status</h2>
                <div className="operator-status-chart-row">
                  <div className="operator-status-donut" style={{ background: `conic-gradient(#299b51 0 ${activePercentage}%, #ffae16 ${activePercentage}% ${activePercentage + expiringPercentage}%, #ee4b4d ${activePercentage + expiringPercentage}% 100%)` }} role="img" aria-label={`${activePercentage}% pelanggan aktif`}><div><strong>{activePercentage}%</strong><span>Aktif</span></div></div>
                  <div className="operator-status-legend"><span><i className="active" />Aktif <b>{counts.active}</b></span><span><i className="expiring" />Segera Berakhir <b>{counts.expiring}</b></span><span><i className="inactive" />Tidak Aktif <b>{counts.inactive}</b></span></div>
                </div>
              </article>

              <article className="operator-status-mascot-card">
                <Image src="/images/operator-cat-mascot.png" alt="" width={150} height={150} />
                <p>Pastikan pelanggan selalu mendapatkan layanan terbaik!</p>
                <Heart size={20} fill="currentColor" />
              </article>
            </aside>
          </section>
        </div>
      </section>

      {selectedSubscription && (
        <div className="operator-status-modal-layer">
          <button type="button" className="operator-status-modal-backdrop" aria-label="Tutup detail langganan" onClick={() => setSelectedSubscription(null)} />
          <section className="operator-status-modal" role="dialog" aria-modal="true" aria-labelledby="operator-status-modal-title">
            <header><div><span className="operator-status-modal-avatar">{selectedSubscription.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><h2 id="operator-status-modal-title">{selectedSubscription.name}</h2><p>{selectedSubscription.email}</p></div></div><button type="button" aria-label="Tutup detail langganan" onClick={() => setSelectedSubscription(null)}><X size={19} /></button></header>
            <dl>
              <div><dt>Paket langganan</dt><dd>{selectedSubscription.plan}</dd></div>
              <div><dt>Status langganan</dt><dd>{selectedSubscription.status}</dd></div>
              <div><dt>Metode pembayaran</dt><dd>{selectedSubscription.paymentMethod === "cash" ? "Tunai" : "Transfer bank"}</dd></div>
              <div><dt>Status pembayaran</dt><dd>{selectedSubscription.paymentStatus}</dd></div>
              <div><dt>Tanggal mulai</dt><dd>{selectedSubscription.startDate}</dd></div>
              <div><dt>Tanggal berakhir</dt><dd>{selectedSubscription.endDate}</dd></div>
            </dl>
            {signedProofUrl && (
              <a className="operator-status-proof-link" href={signedProofUrl} target="_blank" rel="noreferrer">
                Buka foto bukti pembayaran
              </a>
            )}
            {selectedSubscription.paymentMethod === "cash"
              && (selectedSubscription.paymentStatus === "Menunggu Pembayaran" || selectedSubscription.paymentStatus === "Ditolak")
              && (
                <label className="operator-status-proof-upload">
                  {isPaymentActionPending ? "Mengunggah..." : "Catat uang tunai & unggah foto struk"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={isPaymentActionPending}
                    onChange={(event) => void uploadCashReceipt(event)}
                  />
                </label>
              )}
            {selectedSubscription.paymentStatus === "Menunggu Verifikasi" && (
              <div className="operator-status-payment-review">
                <label>
                  Catatan untuk karyawan (wajib saat menolak)
                  <textarea
                    value={paymentReviewNote}
                    maxLength={500}
                    onChange={(event) => setPaymentReviewNote(event.target.value)}
                    placeholder="Contoh: Foto kurang jelas, silakan unggah ulang."
                  />
                </label>
                <div>
                  <button
                    type="button"
                    className="operator-status-payment-reject"
                    disabled={isPaymentActionPending || !paymentReviewNote.trim()}
                    onClick={() => void reviewPayment(false)}
                  >
                    Tolak bukti
                  </button>
                  <button
                    type="button"
                    className="operator-status-payment-approve"
                    disabled={isPaymentActionPending}
                    onClick={() => void reviewPayment(true)}
                  >
                    {isPaymentActionPending ? "Menyimpan..." : "Setujui & aktifkan"}
                  </button>
                </div>
              </div>
            )}
            <button type="button" className="operator-status-modal-close" onClick={() => setSelectedSubscription(null)}>Tutup</button>
          </section>
        </div>
      )}
    </main>
  );
}
