"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Eye,
  Filter,
  Leaf,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import KitchenSidebar from "../_components/KitchenSidebar";
import {
  type KitchenOrder,
  type KitchenOrderStatus,
} from "../_components/orders-data";
import { useKitchenOrders } from "../_components/useKitchenOrders";
import "../dapur.scss";

type OrderFilters = {
  search: string;
  status: string;
  method: string;
  date: string;
};

const emptyFilters: OrderFilters = {
  search: "",
  status: "Semua Status",
  method: "Semua Metode",
  date: "",
};

const statusOptions: KitchenOrderStatus[] = ["Baru", "Diproses", "Dalam Proses", "Siap Diantar", "Selesai"];
const pageSize = 5;

function formatPrice(value: number) {
  return `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;
}

function getInitials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function getNextStatus(status: KitchenOrderStatus): KitchenOrderStatus | null {
  if (status === "Baru") return "Dalam Proses";
  if (status === "Diproses" || status === "Dalam Proses") return "Siap Diantar";
  if (status === "Siap Diantar") return "Selesai";
  return null;
}

export default function PesananMasukPage() {
  const [orders, setOrders] = useKitchenOrders();
  const [draftFilters, setDraftFilters] = useState<OrderFilters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<OrderFilters>(emptyFilters);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<KitchenOrder | null>(null);

  const inProgressCount = orders.filter((order) =>
    order.status === "Baru" || order.status === "Diproses" || order.status === "Dalam Proses",
  ).length;
  const readyCount = orders.filter((order) => order.status === "Siap Diantar").length;
  const completedCount = orders.filter((order) => order.status === "Selesai").length;

  const filteredOrders = useMemo(() => {
    const searchTerm = appliedFilters.search.trim().toLocaleLowerCase("id");
    return orders.filter((order) => {
      const matchesSearch = !searchTerm
        || [order.id, order.customer, order.menu].some((value) => value.toLocaleLowerCase("id").includes(searchTerm));
      const matchesStatus = appliedFilters.status === "Semua Status" || order.status === appliedFilters.status;
      const matchesMethod = appliedFilters.method === "Semua Metode" || order.method === appliedFilters.method;
      const matchesDate = !appliedFilters.date || order.date === appliedFilters.date;
      return matchesSearch && matchesStatus && matchesMethod && matchesDate;
    });
  }, [appliedFilters, orders]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const visibleOrders = filteredOrders.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);
  const percentage = (count: number) => orders.length === 0 ? 0 : Math.round((count / orders.length) * 100);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedFilters(draftFilters);
    setCurrentPage(1);
  }

  function updateOrderStatus(order: KitchenOrder) {
    const nextStatus = getNextStatus(order.status);
    if (!nextStatus) return;
    const updatedOrder = { ...order, status: nextStatus };
    setOrders((currentOrders) => currentOrders.map((currentOrder) =>
      currentOrder.id === order.id ? updatedOrder : currentOrder,
    ));
    setSelectedOrder(updatedOrder);
  }

  return (
    <main className="kitchen-dashboard kitchen-management orders-page">
      <KitchenSidebar active="orders" />
      <div className="kitchen-main kitchen-management-main">
        <header className="stock-hero orders-hero">
          <nav className="stock-breadcrumb" aria-label="Breadcrumb">
            <Link href="/dapur">Dashboard</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span aria-current="page">Pesanan Masuk</span>
          </nav>
          <div className="stock-hero-profile">
            <span className="stock-hero-avatar"><UserRound size={17} /></span>
            <span className="stock-hero-profile-copy"><strong>Chef Budi</strong><small>Admin Dapur</small></span>
            <ChevronDown size={14} className="stock-hero-chevron" aria-hidden="true" />
          </div>
          <Image
            className="stock-hero-cat orders-hero-cat"
            src="/images/fibi-orders-cat.png"
            alt=""
            width={1492}
            height={1024}
            priority
          />
          <div className="stock-hero-title">
            <h1>Pesanan Masuk <Leaf size={19} aria-hidden="true" /></h1>
            <p>Kelola pesanan makanan yang masuk dari pengguna.</p>
          </div>
        </header>

        <section className="stock-summary orders-summary" aria-label="Ringkasan pesanan">
          <article className="stock-summary-card orders-summary-card">
            <span className="stock-summary-icon order-metric-orders"><ShoppingCart size={22} /></span>
            <span className="stock-summary-copy"><small>Total Pesanan</small><strong>{orders.length}</strong><span>Pesanan masuk</span></span>
            <span className="stock-summary-percentage stock-percentage-safe">{percentage(orders.length)}%</span>
          </article>
          <article className="stock-summary-card orders-summary-card">
            <span className="stock-summary-icon order-metric-progress"><Clock3 size={22} /></span>
            <span className="stock-summary-copy"><small>Dalam Proses</small><strong>{inProgressCount}</strong><span>Menunggu disiapkan</span></span>
            <span className="stock-summary-percentage stock-percentage-safe">{percentage(inProgressCount)}%</span>
          </article>
          <article className="stock-summary-card orders-summary-card">
            <span className="stock-summary-icon order-metric-ready"><CircleCheck size={22} /></span>
            <span className="stock-summary-copy"><small>Siap Diantar</small><strong>{readyCount}</strong><span>Siap diserahkan</span></span>
            <span className="stock-summary-percentage stock-percentage-safe">{percentage(readyCount)}%</span>
          </article>
          <article className="stock-summary-card orders-summary-card">
            <span className="stock-summary-icon order-metric-complete"><CheckCircle2 size={22} /></span>
            <span className="stock-summary-copy"><small>Selesai Hari Ini</small><strong>{completedCount}</strong><span>Pesanan selesai</span></span>
            <span className="stock-summary-percentage stock-percentage-safe">{percentage(completedCount)}%</span>
          </article>
        </section>

        <section className="orders-list-section" aria-label="Daftar pesanan masuk">
          <form className="orders-toolbar" onSubmit={applyFilters}>
            <label className="kitchen-search orders-search">
              <ShoppingCart size={17} />
              <input
                type="search"
                placeholder="Cari pesanan..."
                value={draftFilters.search}
                onChange={(event) => setDraftFilters({ ...draftFilters, search: event.target.value })}
                aria-label="Cari pesanan"
              />
            </label>
            <label className="orders-filter-control">
              <span className="kitchen-visually-hidden">Filter status</span>
              <select value={draftFilters.status} onChange={(event) => setDraftFilters({ ...draftFilters, status: event.target.value })}>
                <option>Semua Status</option>
                {statusOptions.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
            <label className="orders-filter-control">
              <span className="kitchen-visually-hidden">Filter metode pemesanan</span>
              <select value={draftFilters.method} onChange={(event) => setDraftFilters({ ...draftFilters, method: event.target.value })}>
                <option>Semua Metode</option>
                <option>GoFood</option>
                <option>GrabFood</option>
              </select>
            </label>
            <label className="orders-date-control">
              <CalendarDays size={16} aria-hidden="true" />
              <span className="kitchen-visually-hidden">Pilih tanggal</span>
              <input
                type="date"
                value={draftFilters.date}
                onChange={(event) => setDraftFilters({ ...draftFilters, date: event.target.value })}
                aria-label="Pilih tanggal pesanan"
              />
            </label>
            <button type="submit" className="orders-filter-button"><Filter size={15} /> Filter</button>
          </form>

          <div className="orders-table-wrap">
            <table className="orders-table">
              <thead>
                <tr>
                  <th scope="col">No. Pesanan</th>
                  <th scope="col">Pelanggan</th>
                  <th scope="col">Menu</th>
                  <th scope="col">Jumlah</th>
                  <th scope="col">Total</th>
                  <th scope="col">Metode</th>
                  <th scope="col">Status</th>
                  <th scope="col">Waktu Pesan</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr key={order.id}>
                    <td><strong className="orders-id">#{order.id}</strong></td>
                    <td>
                      <span className="orders-customer">
                        <span className="orders-customer-avatar" aria-hidden="true">{getInitials(order.customer)}</span>
                        <span>{order.customer}</span>
                      </span>
                    </td>
                    <td className="orders-menu-cell">{order.menu}</td>
                    <td>{order.quantity}</td>
                    <td className="orders-total-cell">{formatPrice(order.total)}</td>
                    <td>
                      <span className="orders-method">
                        <span className={`orders-method-icon orders-method-${order.method.toLocaleLowerCase("id")}`} aria-hidden="true">
                          {order.method === "GoFood" ? "G" : "g"}
                        </span>
                        {order.method}
                      </span>
                    </td>
                    <td><span className={`orders-status orders-status-${order.status.toLocaleLowerCase("id").replaceAll(" ", "-")}`}>{order.status}</span></td>
                    <td>{order.time}</td>
                    <td>
                      <button type="button" className="orders-view-button" onClick={() => setSelectedOrder(order)}>
                        <Eye size={14} /> Lihat <ChevronDown size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
                {visibleOrders.length === 0 && (
                  <tr><td className="orders-empty-cell" colSpan={9}>Pesanan tidak ditemukan. Coba ubah pencarian atau filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="orders-pagination">
            <span>Menampilkan {filteredOrders.length === 0 ? 0 : (visiblePage - 1) * pageSize + 1}–{Math.min(visiblePage * pageSize, filteredOrders.length)} dari {filteredOrders.length} pesanan</span>
            <nav aria-label="Halaman daftar pesanan">
              <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={visiblePage === 1} aria-label="Halaman sebelumnya">
                <ChevronLeft size={17} />
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <button
                  type="button"
                  className={visiblePage === page ? "active" : ""}
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  aria-current={visiblePage === page ? "page" : undefined}
                >
                  {page}
                </button>
              ))}
              <button type="button" onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} disabled={visiblePage === totalPages} aria-label="Halaman berikutnya">
                <ChevronRight size={17} />
              </button>
            </nav>
          </div>
        </section>
      </div>

      {selectedOrder && (
        <div className="kitchen-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedOrder(null);
        }}>
          <section className="kitchen-modal order-detail-modal" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
            <div className="kitchen-modal-heading">
              <div>
                <span>DETAIL PESANAN</span>
                <h2 id="order-detail-title">#{selectedOrder.id}</h2>
                <p>{selectedOrder.customer}</p>
              </div>
              <button type="button" className="kitchen-modal-close" onClick={() => setSelectedOrder(null)} aria-label="Tutup detail pesanan">
                <X size={19} />
              </button>
            </div>
            <dl className="order-detail-list">
              <div><dt>Menu</dt><dd>{selectedOrder.menu}</dd></div>
              <div><dt>Jumlah</dt><dd>{selectedOrder.quantity} porsi</dd></div>
              <div><dt>Total</dt><dd>{formatPrice(selectedOrder.total)}</dd></div>
              <div><dt>Metode</dt><dd>{selectedOrder.method}</dd></div>
              <div><dt>Waktu pesan</dt><dd>{selectedOrder.date} · {selectedOrder.time}</dd></div>
              <div><dt>Status</dt><dd><span className={`orders-status orders-status-${selectedOrder.status.toLocaleLowerCase("id").replaceAll(" ", "-")}`}>{selectedOrder.status}</span></dd></div>
            </dl>
            <div className="order-detail-actions">
              <button type="button" className="kitchen-cancel-button" onClick={() => setSelectedOrder(null)}>Tutup</button>
              <button
                type="button"
                className="kitchen-primary-button"
                disabled={!getNextStatus(selectedOrder.status)}
                onClick={() => updateOrderStatus(selectedOrder)}
              >
                <Check size={16} />
                {getNextStatus(selectedOrder.status) ? `Ubah ke ${getNextStatus(selectedOrder.status)}` : "Pesanan Selesai"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
