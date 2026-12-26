"use client";

import Image from "next/image";
import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  Bell,
  Boxes,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  FileText,
  Package,
  Printer,
  ShoppingCart,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import OperatorSidebar from "./_components/OperatorSidebar";
import OperatorIdentityBadge from "./_components/OperatorIdentityBadge";
import "./operator.scss";

const revenueByPeriod: Record<string, { label: string; actual: number; target: number }[]> = {
  Bulanan: [
    { label: "Jan", actual: 34, target: 41 },
    { label: "Feb", actual: 46, target: 56 },
    { label: "Mar", actual: 50, target: 60 },
    { label: "Apr", actual: 59, target: 76 },
    { label: "Mei", actual: 62, target: 80 },
  ],
  Mingguan: [
    { label: "Sen", actual: 42, target: 54 },
    { label: "Sel", actual: 57, target: 65 },
    { label: "Rab", actual: 49, target: 61 },
    { label: "Kam", actual: 70, target: 78 },
    { label: "Jum", actual: 63, target: 75 },
    { label: "Sab", actual: 38, target: 48 },
  ],
  Tahunan: [
    { label: "2022", actual: 38, target: 47 },
    { label: "2023", actual: 52, target: 60 },
    { label: "2024", actual: 67, target: 74 },
    { label: "2025", actual: 76, target: 84 },
    { label: "2026", actual: 88, target: 96 },
  ],
};

const orders = [
  { time: "14:32", company: "PT. Mandiri Sejahtera", menu: "Nasi Ayam Lada Hitam", portions: 50, status: "Baru", tone: "new" },
  { time: "14:30", company: "PT. Digital Nusantara", menu: "Ayam Teriyaki", portions: 75, status: "Diproses", tone: "processing" },
  { time: "14:28", company: "PT. Inovasi Teknologi", menu: "Paket Sehat Office", portions: 100, status: "Siap Kirim", tone: "ready" },
  { time: "14:25", company: "PT. Prima Solusi", menu: "Nasi Goreng Sehat", portions: 60, status: "Diproses", tone: "processing" },
];

const stockItems = [
  { name: "Brokoli", detail: "Sisa 1.5 kg", level: "Hampir Habis", tone: "low", image: "/images/menu-salad.jpg" },
  { name: "Ayam Fillet", detail: "Sisa 2 kg", level: "Perlu Restok", tone: "restock", image: "/images/menu-ayam-panggang.jpg" },
  { name: "Tomat", detail: "Sisa 3 kg", level: "Aman", tone: "safe", image: "/images/menu-buah.jpg" },
];

const activityItems = [
  { icon: Bell, tone: "yellow", title: "Notifikasi langganan akan berakhir dalam 7 hari untuk PT. Digital Nusantara", time: "2 jam lalu" },
  { icon: CheckCircle2, tone: "green", title: "Langganan PT. Inovasi Teknologi telah diperpanjang", time: "3 jam lalu" },
  { icon: Package, tone: "orange", title: "Stok brokoli mencapai batas minimum", time: "4 jam lalu" },
  { icon: FileText, tone: "blue", title: "Laporan pendapatan bulan ini telah tersedia", time: "Kemarin" },
];

export default function OperatorPage() {
  const [period, setPeriod] = useState("Bulanan");
  const [showNotifications, setShowNotifications] = useState(false);
  const dateLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <main className="operator-page operator-dashboard-page" id="dashboard">
      <OperatorSidebar active="dashboard" />

      <section className="operator-main">
        <header className="operator-header">
          <div className="operator-welcome">
            <span className="operator-eyebrow">RINGKASAN OPERASIONAL</span>
            <h1>Selamat Datang,<br />Operator!</h1>
            <p>Pantau seluruh aktivitas FitBite dalam satu dashboard.</p>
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
                  <a href="#aktivitas" onClick={() => setShowNotifications(false)}>Lihat aktivitas <ArrowRight size={14} /></a>
                </div>
              )}
            </div>
            <OperatorIdentityBadge />
          </div>
        </header>

        <div className="operator-dashboard-content">
          <section className="operator-kpis" aria-label="Ringkasan kinerja">
            <article className="operator-kpi-card" id="pengguna">
              <span className="operator-kpi-icon green"><Users size={23} /></span>
              <div><p>Total Pengguna Aktif</p><strong>2.548 <small className="operator-trend">↑ 5.2%</small></strong><span>Karyawan &amp; Staff Dapur</span></div>
              <div className="operator-sparkline" aria-hidden="true" />
            </article>
            <article className="operator-kpi-card" id="langganan">
              <span className="operator-kpi-icon forest"><ShoppingCart size={23} /></span>
              <div><p>Total Pesanan Bulan Ini</p><strong>4.820 <small className="operator-trend">↑ 8.1%</small></strong><span>Paket Langganan</span></div>
              <div className="operator-sparkline" aria-hidden="true" />
            </article>
            <article className="operator-kpi-card">
              <span className="operator-kpi-icon green"><Wallet size={23} /></span>
              <div><p>Total Pendapatan</p><strong>Rp 125.500.000 <small className="operator-trend">↑ 12.5%</small></strong><span>dari pembayaran langganan</span></div>
              <div className="operator-sparkline" aria-hidden="true" />
            </article>
            <article className="operator-kpi-card">
              <span className="operator-kpi-icon yellow"><Star size={23} /></span>
              <div><p>Rating Kepuasan</p><strong>4.8 <small className="operator-rating">/ 5</small> <small className="operator-trend">↑ +0.1</small></strong><span>dari 2.000+ ulasan</span></div>
              <div className="operator-sparkline" aria-hidden="true" />
            </article>
          </section>

          <section className="operator-dashboard-grid">
            <article className="operator-card operator-revenue-card" id="laporan">
              <div className="operator-card-heading">
                <h2><ChartNoAxesColumnIncreasing size={20} /> Grafik Pendapatan</h2>
                <label className="operator-period-select">
                  <span className="operator-visually-hidden">Periode grafik pendapatan</span>
                  <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                    <option>Bulanan</option><option>Mingguan</option><option>Tahunan</option>
                  </select>
                  <ChevronDown size={14} />
                </label>
              </div>
              <div className="operator-chart-legend"><span><i /> Pendapatan</span><span><i /> Target</span></div>
              <div className="operator-bar-chart" role="img" aria-label={`Grafik pendapatan ${period.toLowerCase()} dan target`}>
                <div className="operator-y-axis"><span>100 jt</span><span>75 jt</span><span>50 jt</span><span>25 jt</span><span>0 jt</span></div>
                <div className="operator-chart-plot">
                  <div className="operator-chart-gridlines"><i /><i /><i /><i /><i /></div>
                  <div className="operator-bars">
                    {revenueByPeriod[period].map((item) => (
                      <div className="operator-bar-group" key={item.label}>
                        <div className="operator-bar-pair">
                          <span className="operator-bar actual" style={{ height: `${item.actual}%` }} />
                          <span className="operator-bar target" style={{ height: `${item.target}%` }} />
                        </div>
                        <span className="operator-bar-label">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>

            <article className="operator-card operator-subscription-card" id="status">
              <div className="operator-card-heading">
                <h2><CalendarDays size={20} /> Status Langganan</h2>
                <a href="#langganan">Lihat Semua <ArrowRight size={14} /></a>
              </div>
              <div className="operator-donut-content">
                <div className="operator-donut" role="img" aria-label="3.254 total langganan, 2.842 aktif dan 412 tidak aktif"><div><strong>3.254</strong><span>Total Langganan</span></div></div>
                <div className="operator-donut-legend">
                  <span><i className="active" />Aktif <b>2.842 <small>(87.4%)</small></b></span>
                  <span><i className="inactive" />Tidak Aktif <b>412 <small>(12.6%)</small></b></span>
                </div>
              </div>
              <div className="operator-expiring-note">
                <Bell size={18} /><p><strong>418 langganan</strong> akan berakhir dalam 7 hari ke depan</p><a href="#aktivitas">Kirim Notifikasi <ArrowRight size={14} /></a>
              </div>
            </article>

            <article className="operator-card operator-activity-card" id="aktivitas">
              <div className="operator-card-heading">
                <h2><Clock3 size={20} /> Aktivitas Terbaru</h2>
                <a href="#aktivitas">Lihat Semua <ArrowRight size={14} /></a>
              </div>
              <div className="operator-activity-list">
                {activityItems.map(({ icon: Icon, tone, title, time }) => (
                  <div className="operator-activity-item" key={title}>
                    <span className={`operator-activity-icon ${tone}`}><Icon size={17} /></span>
                    <p>{title}<small>{time}</small></p>
                  </div>
                ))}
              </div>
            </article>

            <article className="operator-card operator-orders-card" id="pesanan">
              <div className="operator-card-heading">
                <h2><ClipboardList size={20} /> Pesanan Terbaru <span className="operator-live-badge"><i /> Live</span></h2>
                <a href="#pesanan">Lihat Semua <ArrowRight size={14} /></a>
              </div>
              <div className="operator-table-wrap">
                <table className="operator-orders-table">
                  <thead><tr><th>Waktu</th><th>Perusahaan</th><th>Menu</th><th>Porsi</th><th>Status</th></tr></thead>
                  <tbody>{orders.map((order) => <tr key={order.time}><td>{order.time}</td><td>{order.company}</td><td>{order.menu}</td><td>{order.portions}</td><td><span className={`operator-order-status ${order.tone}`}>{order.status}</span></td></tr>)}</tbody>
                </table>
              </div>
            </article>

            <article className="operator-card operator-stock-card" id="stok">
              <div className="operator-card-heading">
                <h2><Package size={20} /> Stok Bahan Menipis</h2>
                <a href="#stok">Lihat Detail <ArrowRight size={14} /></a>
              </div>
              <div className="operator-stock-list">
                {stockItems.map((item) => (
                  <div className="operator-stock-item" key={item.name}>
                    <Image src={item.image} alt="" width={46} height={42} />
                    <div className="operator-stock-copy"><strong>{item.name}</strong><span>{item.detail}</span></div>
                    <span className={`operator-stock-level ${item.tone}`}>{item.level}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="operator-card operator-backup-card" id="backup">
              <div className="operator-card-heading"><h2><Boxes size={20} /> Backup &amp; Laporan</h2></div>
              <div className="operator-backup-actions">
                <div className="operator-backup-tile"><ArrowDownToLine size={21} /><strong>Backup Data</strong><span>(Sekarang)</span></div>
                <div className="operator-backup-tile"><FileText size={21} /><strong>Laporan Bulanan</strong><span>(PDF)</span></div>
              </div>
              <div className="operator-print-row"><Printer size={16} /> Cetak Laporan</div>
            </article>
          </section>
        </div>
      </section>
    </main>
  );
}
