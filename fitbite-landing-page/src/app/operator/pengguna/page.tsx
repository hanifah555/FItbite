"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarDays,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Eye,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  Users,
  UserRound,
  X,
} from "lucide-react";
import OperatorSidebar from "../_components/OperatorSidebar";
import OperatorIdentityBadge from "../_components/OperatorIdentityBadge";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";
import "../operator.scss";
import "./pengguna.scss";

type UserRole = "Karyawan" | "Admin Dapur" | "Operator";
type AccountStatus = "Aktif" | "Nonaktif";
type OperatorUser = {
  id: string;
  profileId: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  lastLogin: string;
};
type RoleFilter = "Semua Pengguna" | UserRole;

const pageSize = 6;

function getInitials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function OperatorUsersPage() {
  const [users, setUsers] = useState<OperatorUser[]>([]);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("Semua Pengguna");
  const [statusFilter, setStatusFilter] = useState<"Semua Status" | AccountStatus>("Semua Status");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<OperatorUser | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, is_active, last_sign_in_at")
        .order("created_at", { ascending: false });

      if (error) {
        reportBackendError("Daftar pengguna gagal dimuat", error);
        return;
      }
      if (!active) return;

      setUsers((data ?? []).map((profile) => ({
        id: profile.id.slice(0, 8).toUpperCase(),
        name: profile.full_name || "Pengguna FitBite",
        email: profile.email,
        role: profile.role === "admin" || profile.role === "kitchen" ? "Admin Dapur" : profile.role === "operator" ? "Operator" : "Karyawan",
        status: profile.is_active ? "Aktif" : "Nonaktif",
        lastLogin: profile.last_sign_in_at
          ? new Intl.DateTimeFormat("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Asia/Jakarta",
            }).format(new Date(profile.last_sign_in_at))
          : "Belum pernah login",
        profileId: profile.id,
      })));
    }

    void loadUsers();
    const channel = supabase
      .channel("operator-user-profiles")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        void loadUsers();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime pengguna gagal", new Error(status));
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const counts = useMemo(() => ({
    all: users.length,
    employees: users.filter((user) => user.role === "Karyawan").length,
    kitchen: users.filter((user) => user.role === "Admin Dapur").length,
    operators: users.filter((user) => user.role === "Operator").length,
    active: users.filter((user) => user.status === "Aktif").length,
  }), [users]);

  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id");
    return users.filter((user) => {
      const matchesRole = roleFilter === "Semua Pengguna" || user.role === roleFilter;
      const matchesStatus = statusFilter === "Semua Status" || user.status === statusFilter;
      const matchesQuery = !normalizedQuery
        || `${user.name} ${user.email} ${user.id}`.toLocaleLowerCase("id").includes(normalizedQuery);
      return matchesRole && matchesStatus && matchesQuery;
    });
  }, [query, roleFilter, statusFilter, users]);

  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const firstItem = filteredUsers.length ? (currentPage - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(currentPage * pageSize, filteredUsers.length);
  const now = new Date();
  const dateLabel = `1 – ${new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()} ${new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now)}`;

  async function toggleUserStatus(userId: string) {
    const user = users.find((item) => item.id === userId);
    if (!user) return;
    const nextIsActive = user.status !== "Aktif";
    const { error } = await supabase.rpc("set_profile_active", {
      p_profile_id: user.profileId,
      p_is_active: nextIsActive,
    });
    if (error) {
      reportBackendError("Status akun gagal diperbarui", error);
      setOpenMenuId(null);
      return;
    }

    setUsers((currentUsers) => currentUsers.map((item) => item.id === userId
      ? { ...item, status: nextIsActive ? "Aktif" : "Nonaktif" }
      : item));
    setOpenMenuId(null);
  }

  function changeRoleFilter(role: RoleFilter) {
    setRoleFilter(role);
    setPage(1);
  }

  function changeStatusFilter(status: "Semua Status" | AccountStatus) {
    setStatusFilter(status);
    setPage(1);
  }

  return (
    <main className="operator-page operator-users-page">
      <OperatorSidebar active="users" />
      <section className="operator-main operator-users-main">
        <header className="operator-header operator-users-header">
          <div className="operator-welcome">
            <h1>Kelola Pengguna</h1>
            <p>Pantau dan kelola seluruh akun pengguna FitBite.</p>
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
                <Bell size={20} /><span className="operator-notification-count">3</span>
              </button>
              {showNotifications && (
                <div className="operator-notification-popover" role="status">
                  <strong>Notifikasi terbaru</strong>
                  <span>3 hal perlu diperhatikan hari ini.</span>
                </div>
              )}
            </div>
            <OperatorIdentityBadge className="operator-users-profile" copyClassName="operator-users-profile-copy" />
          </div>
        </header>

        <div className="operator-users-content">
          <section className="operator-user-stats" aria-label="Ringkasan pengguna">
            <article className="operator-user-stat">
              <span className="operator-user-stat-icon"><Users size={24} /></span>
              <div><p>Total Pengguna</p><strong>{counts.all.toLocaleString("id-ID")} <small>↑ 6.2%</small></strong></div>
              <i aria-hidden="true" />
            </article>
            <article className="operator-user-stat">
              <span className="operator-user-stat-icon"><UserRound size={24} /></span>
              <div><p>Karyawan</p><strong>{counts.employees.toLocaleString("id-ID")} <small>↑ 5.1%</small></strong></div>
              <i aria-hidden="true" />
            </article>
            <article className="operator-user-stat">
              <span className="operator-user-stat-icon"><ChefHat size={24} /></span>
              <div><p>Admin Dapur</p><strong>{counts.kitchen.toLocaleString("id-ID")} <small>↑ 8.7%</small></strong></div>
              <i aria-hidden="true" />
            </article>
            <article className="operator-user-stat">
              <span className="operator-user-stat-icon"><CircleCheck size={24} /></span>
              <div><p>Akun Aktif</p><strong>{counts.active.toLocaleString("id-ID")} <small>↑ 5.9%</small></strong></div>
              <i aria-hidden="true" />
            </article>
          </section>

          <section className="operator-user-directory" aria-label="Daftar pengguna">
            <div className="operator-user-toolbar">
              <div className="operator-user-tabs" role="tablist" aria-label="Filter peran pengguna">
                {([
                  ["Semua Pengguna", counts.all],
                  ["Karyawan", counts.employees],
                  ["Admin Dapur", counts.kitchen],
                  ["Operator", counts.operators],
                ] as const).map(([role, count]) => (
                  <button
                    className={`operator-user-tab${roleFilter === role ? " active" : ""}`}
                    type="button"
                    role="tab"
                    aria-selected={roleFilter === role}
                    key={role}
                    onClick={() => changeRoleFilter(role)}
                  >
                    {role}<span>{count.toLocaleString("id-ID")}</span>
                  </button>
                ))}
              </div>
              <div className="operator-user-controls">
                <label className="operator-user-search">
                  <Search size={17} />
                  <span className="operator-user-visually-hidden">Cari nama, email, atau ID</span>
                  <input
                    type="search"
                    placeholder="Cari nama, email, atau ID..."
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                  />
                </label>
                <label className="operator-user-filter">
                  <SlidersHorizontal size={16} />
                  <span className="operator-user-visually-hidden">Filter status akun</span>
                  <select value={statusFilter} onChange={(event) => changeStatusFilter(event.target.value as "Semua Status" | AccountStatus)}>
                    <option>Semua Status</option>
                    <option>Aktif</option>
                    <option>Nonaktif</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="operator-user-table-wrap">
              <table className="operator-user-table">
                <thead>
                  <tr><th>Nama Pengguna</th><th>Email</th><th>Peran</th><th>Status Akun</th><th>Login Terakhir</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="operator-user-name">
                          <span>{getInitials(user.name)}</span>
                          <div><strong>{user.name}</strong><small>#{user.id}</small></div>
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td><span className={`operator-user-role ${user.role === "Karyawan" ? "employee" : user.role === "Admin Dapur" ? "kitchen" : "operator"}`}>{user.role}</span></td>
                      <td><span className={`operator-user-status ${user.status === "Aktif" ? "active" : "inactive"}`}><i />{user.status}</span></td>
                      <td>{user.lastLogin}</td>
                      <td>
                        <div className="operator-user-row-actions">
                          <button type="button" className="operator-user-detail-button" onClick={() => setSelectedUser(user)}><Eye size={15} /> Detail</button>
                          <div className="operator-user-menu-wrap">
                            <button
                              type="button"
                              className="operator-user-menu-button"
                              aria-label={`Aksi lainnya untuk ${user.name}`}
                              aria-expanded={openMenuId === user.id}
                              onClick={() => setOpenMenuId(openMenuId === user.id ? null : user.id)}
                            ><MoreHorizontal size={18} /></button>
                            {openMenuId === user.id && (
                              <div className="operator-user-action-menu">
                                <button type="button" onClick={() => toggleUserStatus(user.id)}>
                                  {user.status === "Aktif" ? "Nonaktifkan akun" : "Aktifkan akun"}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {visibleUsers.length === 0 && (
                    <tr><td className="operator-user-empty" colSpan={6}>Pengguna tidak ditemukan. Coba kata kunci atau filter lain.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="operator-user-pagination">
              <p>Menampilkan {firstItem}–{lastItem} dari {filteredUsers.length} pengguna</p>
              <nav aria-label="Halaman daftar pengguna">
                <button type="button" aria-label="Halaman sebelumnya" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={16} /></button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    className={currentPage === pageNumber ? "active" : ""}
                    type="button"
                    aria-label={`Halaman ${pageNumber}`}
                    aria-current={currentPage === pageNumber ? "page" : undefined}
                    key={pageNumber}
                    onClick={() => setPage(pageNumber)}
                  >{pageNumber}</button>
                ))}
                <button type="button" aria-label="Halaman berikutnya" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}><ChevronRight size={16} /></button>
              </nav>
            </footer>
          </section>
          <p className="operator-user-demo-note">Status akun tersimpan langsung di Supabase.</p>
        </div>
      </section>

      {selectedUser && (
        <div className="operator-user-modal-layer">
          <button className="operator-user-modal-backdrop" type="button" aria-label="Tutup detail pengguna" onClick={() => setSelectedUser(null)} />
          <section className="operator-user-modal" role="dialog" aria-modal="true" aria-labelledby="operator-user-modal-title">
            <header><div><span className="operator-user-modal-avatar">{getInitials(selectedUser.name)}</span><div><h2 id="operator-user-modal-title">{selectedUser.name}</h2><p>#{selectedUser.id}</p></div></div><button type="button" aria-label="Tutup detail pengguna" onClick={() => setSelectedUser(null)}><X size={20} /></button></header>
            <dl>
              <div><dt>Email</dt><dd>{selectedUser.email}</dd></div>
              <div><dt>Peran</dt><dd>{selectedUser.role}</dd></div>
              <div><dt>Status akun</dt><dd>{selectedUser.status}</dd></div>
              <div><dt>Login terakhir</dt><dd>{selectedUser.lastLogin}</dd></div>
            </dl>
            <button type="button" className="operator-user-modal-close" onClick={() => setSelectedUser(null)}>Tutup</button>
          </section>
        </div>
      )}
    </main>
  );
}
