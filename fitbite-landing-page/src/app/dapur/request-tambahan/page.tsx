"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  ConciergeBell,
  Eye,
  Leaf,
  Search,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import KitchenSidebar from "../_components/KitchenSidebar";
import { type KitchenRequest, type KitchenRequestStatus } from "../_components/requests-data";
import { useKitchenRequests } from "../_components/useKitchenRequests";
import "../dapur.scss";

const pageSize = 3;
const requestStatuses: KitchenRequestStatus[] = ["Menunggu Konfirmasi", "Diproses", "Selesai"];

function getInitials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function formatRequestDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

export default function RequestTambahanPage() {
  const [requests, setRequests] = useKitchenRequests();
  const [activeStatus, setActiveStatus] = useState<KitchenRequestStatus>("Menunggu Konfirmasi");
  const [query, setQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState<KitchenRequest | null>(null);

  const statusCounts = useMemo(() => requests.reduce(
    (counts, request) => {
      counts[request.status] += 1;
      return counts;
    },
    { "Menunggu Konfirmasi": 0, Diproses: 0, Selesai: 0 },
  ), [requests]);

  const filteredRequests = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase("id");
    return requests.filter((request) => {
      const matchesStatus = request.status === activeStatus;
      const matchesSearch = !searchTerm
        || [request.id, request.customer, request.item].some((value) => value.toLocaleLowerCase("id").includes(searchTerm));
      const matchesDate = !dateFilter || request.date === dateFilter;
      return matchesStatus && matchesSearch && matchesDate;
    });
  }, [activeStatus, dateFilter, query, requests]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const visibleRequests = filteredRequests.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);

  function changeStatus(status: KitchenRequestStatus) {
    setActiveStatus(status);
    setCurrentPage(1);
  }

  function updateRequestStatus(request: KitchenRequest) {
    const nextStatus: KitchenRequestStatus | null = request.status === "Menunggu Konfirmasi"
      ? "Diproses"
      : request.status === "Diproses"
        ? "Selesai"
        : null;
    if (!nextStatus) return;

    const updatedRequest = { ...request, status: nextStatus };
    setRequests((currentRequests) => currentRequests.map((currentRequest) =>
      currentRequest.id === request.id ? updatedRequest : currentRequest,
    ));
    setSelectedRequest(updatedRequest);
  }

  function updateSearch(value: string) {
    setQuery(value);
    setCurrentPage(1);
  }

  function updateDate(value: string) {
    setDateFilter(value);
    setCurrentPage(1);
  }

  return (
    <main className="kitchen-dashboard kitchen-management requests-page">
      <KitchenSidebar active="requests" />
      <div className="kitchen-main kitchen-management-main">
        <header className="stock-hero requests-hero">
          <nav className="stock-breadcrumb" aria-label="Breadcrumb">
            <Link href="/dapur">Dashboard</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span aria-current="page">Request Tambahan</span>
          </nav>
          <div className="stock-hero-profile">
            <span className="stock-hero-avatar"><UserRound size={17} /></span>
            <span className="stock-hero-profile-copy"><strong>Chef Budi</strong><small>Admin Dapur</small></span>
            <ChevronDown size={14} className="stock-hero-chevron" aria-hidden="true" />
          </div>
          <Image
            className="stock-hero-cat requests-hero-cat"
            src="/images/fibi-requests-cat.png"
            alt=""
            width={1130}
            height={768}
            priority
          />
          <div className="stock-hero-title">
            <h1>Permintaan Makanan Tambahan <Leaf size={19} aria-hidden="true" /></h1>
            <p>Kelola permintaan makanan tambahan dari pelanggan.</p>
          </div>
        </header>

        <section className="requests-welcome" aria-label="Informasi request tambahan">
          <span className="requests-welcome-icon"><ConciergeBell size={33} /></span>
          <span>
            <strong>Permintaan Makanan Tambahan</strong>
            <small>Pastikan setiap permintaan pelanggan terpenuhi dengan baik!</small>
          </span>
        </section>

        <div className="requests-tabs" role="tablist" aria-label="Status request">
          {requestStatuses.map((status) => {
            const Icon = status === "Menunggu Konfirmasi" ? Clock3 : status === "Diproses" ? Settings : CircleCheck;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={activeStatus === status}
                className={`requests-tab${activeStatus === status ? " active" : ""}`}
                key={status}
                onClick={() => changeStatus(status)}
              >
                <Icon size={17} />
                <span>{status}</span>
                <strong>{statusCounts[status]}</strong>
              </button>
            );
          })}
        </div>

        <section className="requests-list-section" aria-label={`${activeStatus} requests`}>
          <div className="requests-toolbar">
            <label className="kitchen-search requests-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Cari permintaan..."
                value={query}
                onChange={(event) => updateSearch(event.target.value)}
                aria-label="Cari permintaan"
              />
            </label>
            <label className="requests-date-control">
              <CalendarDays size={17} aria-hidden="true" />
              <span className="kitchen-visually-hidden">Pilih tanggal</span>
              <input
                type="date"
                value={dateFilter}
                onChange={(event) => updateDate(event.target.value)}
                aria-label="Pilih tanggal permintaan"
              />
              <ChevronDown size={14} aria-hidden="true" />
            </label>
          </div>

          <div className="requests-list">
            {visibleRequests.map((request) => (
              <article className="request-card" key={request.id}>
                <div className="request-customer">
                  <span className="request-avatar" aria-hidden="true">{getInitials(request.customer)}</span>
                  <span className="request-customer-info">
                    <strong>{request.customer}</strong>
                    <small>#{request.id}</small>
                    <small className="request-time"><Clock3 size={12} /> {request.time} · {formatRequestDate(request.date)}</small>
                  </span>
                </div>
                <div className="request-item">
                  <div className="request-item-image">
                    <Image src={request.image} alt="" fill sizes="64px" />
                  </div>
                  <div className="request-item-info">
                    <strong>{request.item}</strong>
                    <small>{request.quantity} {request.unit}</small>
                    <span className="request-note"><b>“</b> {request.note}</span>
                  </div>
                </div>
                <div className="request-card-status">
                  <span className={`request-status request-status-${request.status.toLocaleLowerCase("id").replaceAll(" ", "-")}`}>
                    {request.status}
                  </span>
                  <div className="request-card-actions">
                    {request.status !== "Selesai" && (
                      <button type="button" className="request-process-button" onClick={() => updateRequestStatus(request)}>
                        {request.status === "Menunggu Konfirmasi" ? <Settings size={15} /> : <Check size={15} />}
                        {request.status === "Menunggu Konfirmasi" ? "Proses" : "Selesaikan"}
                      </button>
                    )}
                    <button type="button" className="request-detail-button" onClick={() => setSelectedRequest(request)}>
                      <Eye size={14} /> Lihat Detail
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {visibleRequests.length === 0 && (
              <p className="requests-empty-state">Tidak ada request yang cocok. Coba ubah pencarian atau tanggal.</p>
            )}
          </div>

          <div className="requests-pagination">
            <span>Menampilkan {filteredRequests.length === 0 ? 0 : (visiblePage - 1) * pageSize + 1}–{Math.min(visiblePage * pageSize, filteredRequests.length)} dari {filteredRequests.length} permintaan</span>
            <nav aria-label="Halaman daftar request">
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

      {selectedRequest && (
        <div className="kitchen-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedRequest(null);
        }}>
          <section className="kitchen-modal request-detail-modal" role="dialog" aria-modal="true" aria-labelledby="request-detail-title">
            <div className="kitchen-modal-heading">
              <div>
                <span>REQUEST TAMBAHAN</span>
                <h2 id="request-detail-title">#{selectedRequest.id}</h2>
                <p>{selectedRequest.customer}</p>
              </div>
              <button type="button" className="kitchen-modal-close" onClick={() => setSelectedRequest(null)} aria-label="Tutup detail request">
                <X size={19} />
              </button>
            </div>
            <dl className="request-detail-list">
              <div><dt>Permintaan</dt><dd>{selectedRequest.item}</dd></div>
              <div><dt>Jumlah</dt><dd>{selectedRequest.quantity} {selectedRequest.unit}</dd></div>
              <div><dt>Catatan</dt><dd>{selectedRequest.note}</dd></div>
              <div><dt>Waktu</dt><dd>{selectedRequest.time} · {formatRequestDate(selectedRequest.date)}</dd></div>
              <div>
                <dt>Status</dt>
                <dd><span className={`request-status request-status-${selectedRequest.status.toLocaleLowerCase("id").replaceAll(" ", "-")}`}>{selectedRequest.status}</span></dd>
              </div>
            </dl>
            <div className="request-detail-actions">
              <button type="button" className="kitchen-cancel-button" onClick={() => setSelectedRequest(null)}>Tutup</button>
              {selectedRequest.status !== "Selesai" && (
                <button type="button" className="kitchen-primary-button" onClick={() => updateRequestStatus(selectedRequest)}>
                  <Check size={16} />
                  {selectedRequest.status === "Menunggu Konfirmasi" ? "Mulai Proses" : "Selesaikan Request"}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
