"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bike,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  RefreshCw,
  Search,
  Soup,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import KitchenSidebar from "../_components/KitchenSidebar";
import { type KitchenOrder, type KitchenOrderStatus } from "../_components/orders-data";
import { useKitchenOrders } from "../_components/useKitchenOrders";
import "../dapur.scss";

type OrderFilters = {
  search: string;
  status: string;
  date: string;
};

const pageSize = 4;
const statusOptions: KitchenOrderStatus[] = ["Baru", "Diproses", "Dalam Proses", "Siap Diantar", "Selesai"];

function getNextStatus(status: KitchenOrderStatus): KitchenOrderStatus | null {
  if (status === "Baru") return "Dalam Proses";
  if (status === "Diproses" || status === "Dalam Proses") return "Siap Diantar";
  if (status === "Siap Diantar") return "Selesai";
  return null;
}

function getStatusLabel(status: KitchenOrderStatus) {
  return status === "Baru" || status === "Diproses" ? "Dalam Proses" : status;
}

function getStatusTone(status: KitchenOrderStatus) {
  if (status === "Siap Diantar") return "ready";
  if (status === "Selesai") return "done";
  return "progress";
}

function getMenuImage(menu: string) {
  const name = menu.toLocaleLowerCase("id");
  if (name.includes("salmon") || name.includes("ikan")) return "/images/menu-salmon.jpg";
  if (name.includes("tempe") || name.includes("tahu")) return "/images/menu-tempe.jpg";
  if (name.includes("salad")) return "/images/menu-salad.jpg";
  if (name.includes("oatmeal")) return "/images/menu-oatmeal.jpg";
  if (name.includes("kari")) return "/images/menu-ayam-kari.jpg";
  return "/images/menu-ayam-panggang.jpg";
}

export default function StatusPesananPage() {
  const [orders, setOrders] = useKitchenOrders();
  const [filters, setFilters] = useState<OrderFilters>({ search: "", status: "Semua Status", date: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<KitchenOrder | null>(null);

  const inProgressCount = orders.filter((order) =>
    order.status === "Baru" || order.status === "Diproses" || order.status === "Dalam Proses",
  ).length;
  const readyCount = orders.filter((order) => order.status === "Siap Diantar").length;
  const completedCount = orders.filter((order) => order.status === "Selesai").length;

  const filteredOrders = useMemo(() => {
    const searchTerm = filters.search.trim().toLocaleLowerCase("id");
    return orders
      .filter((order) => {
        const matchesSearch = !searchTerm
          || [order.id, order.customer, order.menu].some((value) => value.toLocaleLowerCase("id").includes(searchTerm));
        const matchesStatus = filters.status === "Semua Status"
          || (filters.status === "Dalam Proses"
            ? order.status === "Baru" || order.status === "Diproses" || order.status === "Dalam Proses"
            : order.status === filters.status);
        const matchesDate = !filters.date || order.date === filters.date;
        return matchesSearch && matchesStatus && matchesDate;
      })
      .sort((first, second) => `${second.date} ${second.time}`.localeCompare(`${first.date} ${first.time}`));
  }, [filters, orders]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const visibleOrders = filteredOrders.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);

  function updateOrderStatus(order: KitchenOrder) {
    const nextStatus = getNextStatus(order.status);
    if (!nextStatus) return;
    setOrders((currentOrders) => currentOrders.map((currentOrder) =>
      currentOrder.id === order.id ? { ...currentOrder, status: nextStatus } : currentOrder,
    ));
  }

  return (
    <main className="kitchen-dashboard kitchen-management status-order-page">
      <KitchenSidebar active="status" />
      <div className="kitchen-main kitchen-management-main status-order-main">
        <header className="stock-hero orders-hero status-order-hero">
          <nav className="stock-breadcrumb" aria-label="Breadcrumb">
            <Link href="/dapur">Dashboard</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span aria-current="page">Status Pesanan</span>
          </nav>
          <div className="stock-hero-profile">
            <span className="stock-hero-avatar"><UserRound size={17} /></span>
            <span className="stock-hero-profile-copy"><strong>Chef Budi</strong><small>Dapur</small></span>
            <ChevronDown size={14} className="stock-hero-chevron" aria-hidden="true" />
          </div>
          <Image
            className="stock-hero-cat status-order-cat"
            src="/images/dashboard-chef-cat-cloche.png"
            alt=""
            width={1150}
            height={768}
            priority
          />
          <div className="stock-hero-title">
            <h1>Status Pesanan</h1>
            <p>Pantau dan perbarui status pesanan pelanggan dengan mudah.</p>
          </div>
        </header>

        <section className="status-order-summary" aria-label="Ringkasan status pesanan">
          <article className="status-order-summary-total">
            <span className="status-order-summary-icon"><ClipboardCheck size={42} /></span>
            <span className="status-order-summary-copy"><small>Total Pesanan</small><strong>{orders.length}</strong><span>Hari Ini</span></span>
          </article>
          <article>
            <span className="status-order-summary-icon"><Soup size={40} /></span>
            <span className="status-order-summary-copy"><small>Dalam Proses</small><strong>{inProgressCount}</strong><span>Pesanan</span></span>
          </article>
          <article>
            <span className="status-order-summary-icon"><CheckCircle2 size={40} /></span>
            <span className="status-order-summary-copy"><small>Siap Diantar</small><strong>{readyCount}</strong><span>Pesanan</span></span>
          </article>
          <article>
            <span className="status-order-summary-icon"><Bike size={40} /></span>
            <span className="status-order-summary-copy"><small>Selesai</small><strong>{completedCount}</strong><span>Pesanan</span></span>
          </article>
        </section>

        <section className="status-order-list" aria-label="Daftar status pesanan">
          <div className="status-order-toolbar">
            <label className="status-order-search">
              <Search size={20} />
              <input
                type="search"
                placeholder="Cari nomor pesanan..."
                value={filters.search}
                onChange={(event) => {
                  setFilters({ ...filters, search: event.target.value });
                  setCurrentPage(1);
                }}
                aria-label="Cari nomor pesanan"
              />
            </label>
            <label className="status-order-date">
              <CalendarDays size={18} aria-hidden="true" />
              <span className="kitchen-visually-hidden">Pilih tanggal</span>
              <input
                type="date"
                value={filters.date}
                onChange={(event) => {
                  setFilters({ ...filters, date: event.target.value });
                  setCurrentPage(1);
                }}
                aria-label="Pilih tanggal pesanan"
              />
              <ChevronDown size={15} aria-hidden="true" />
            </label>
            <label className="status-order-filter">
              <span className="kitchen-visually-hidden">Filter status</span>
              <select
                value={filters.status}
                onChange={(event) => {
                  setFilters({ ...filters, status: event.target.value });
                  setCurrentPage(1);
                }}
                aria-label="Filter status"
              >
                <option>Semua Status</option>
                {statusOptions.map((status) => <option key={status}>{status}</option>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
          </div>

          <div className="status-order-table-scroll">
            <table className="status-order-table">
              <thead>
                <tr>
                  <th scope="col">No. Pesanan</th>
                  <th scope="col">Nama Pelanggan</th>
                  <th scope="col">Menu</th>
                  <th scope="col">Jumlah</th>
                  <th scope="col">Status</th>
                  <th scope="col">Waktu Pesanan</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => {
                  const isComplete = order.status === "Selesai";
                  return (
                    <tr key={order.id}>
                      <td><strong className="status-order-id">#{order.id}</strong></td>
                      <td className="status-order-customer">{order.customer}</td>
                      <td>
                        <span className="status-order-menu">
                          <span className="status-order-menu-image">
                            <Image src={getMenuImage(order.menu)} alt="" fill sizes="64px" />
                          </span>
                          <strong>{order.menu.split(" + ")[0]}</strong>
                        </span>
                      </td>
                      <td>{order.quantity} porsi</td>
                      <td><span className={`status-order-badge ${getStatusTone(order.status)}`}><i />{getStatusLabel(order.status)}</span></td>
                      <td className="status-order-time">{order.time.replace(" WIB", "")}</td>
                      <td>
                        {isComplete ? (
                          <button type="button" className="status-order-action" onClick={() => setSelectedOrder(order)}>
                            <Eye size={16} /> Lihat Detail
                          </button>
                        ) : (
                          <button type="button" className="status-order-action" onClick={() => updateOrderStatus(order)}>
                            <RefreshCw size={15} /> Update Status
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visibleOrders.length === 0 && (
                  <tr><td className="status-order-empty" colSpan={7}>Pesanan tidak ditemukan. Coba ubah pencarian atau filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="status-order-pagination">
            <span>Menampilkan {filteredOrders.length === 0 ? 0 : (visiblePage - 1) * pageSize + 1}–{Math.min(visiblePage * pageSize, filteredOrders.length)} dari {filteredOrders.length} pesanan</span>
            <nav aria-label="Halaman daftar status pesanan">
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
          <section className="kitchen-modal order-detail-modal" role="dialog" aria-modal="true" aria-labelledby="status-order-detail-title">
            <div className="kitchen-modal-heading">
              <div>
                <span>DETAIL PESANAN</span>
                <h2 id="status-order-detail-title">#{selectedOrder.id}</h2>
                <p>{selectedOrder.customer}</p>
              </div>
              <button type="button" className="kitchen-modal-close" onClick={() => setSelectedOrder(null)} aria-label="Tutup detail pesanan">
                <X size={19} />
              </button>
            </div>
            <p className="status-order-detail-menu">{selectedOrder.menu} · {selectedOrder.quantity} porsi</p>
            <span className={`status-order-badge ${getStatusTone(selectedOrder.status)}`}><i />{getStatusLabel(selectedOrder.status)}</span>
            <div className="order-detail-actions">
              <button type="button" className="kitchen-cancel-button" onClick={() => setSelectedOrder(null)}>Tutup</button>
              <button type="button" className="kitchen-primary-button" disabled={!getNextStatus(selectedOrder.status)} onClick={() => {
                updateOrderStatus(selectedOrder);
                setSelectedOrder(null);
              }}>
                <Check size={16} /> {getNextStatus(selectedOrder.status) ? `Ubah ke ${getNextStatus(selectedOrder.status)}` : "Pesanan Selesai"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
