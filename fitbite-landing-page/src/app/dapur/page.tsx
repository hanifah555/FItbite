"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  AlertTriangle,
  Building2,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Package,
  Star,
  ThumbsUp,
  Utensils,
  Users,
} from "lucide-react";
import KitchenSidebar from "./_components/KitchenSidebar";
import { getKitchenInventoryStatus } from "./_components/inventory-data";
import { type KitchenOrder } from "./_components/orders-data";
import { useKitchenInventory } from "./_components/useKitchenInventory";
import { useKitchenOrders } from "./_components/useKitchenOrders";
import "./dapur.scss";

type DashboardEvaluation = {
  rating: number;
  ratingChange: number;
  ratingTrend: number[];
  satisfactionTrend: number[];
};

type ChartSeries = {
  labels: string[];
  rating: number[];
  satisfaction: number[];
};

const evaluationStorageKey = "fitbite-dapur-evaluasi-v1";
const defaultEvaluation: DashboardEvaluation = {
  rating: 4.8,
  ratingChange: 0.1,
  ratingTrend: [3.6, 4.2, 4.3, 4.25, 4.55, 4.7, 4.8],
  satisfactionTrend: [2.9, 3.6, 3.3, 3.7, 4.0, 4.05, 4.2],
};
const weekDays = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function isDashboardEvaluation(value: unknown): value is DashboardEvaluation {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Record<string, unknown>;
  const isSeries = (series: unknown) =>
    Array.isArray(series) && series.length === 7
    && series.every((point) => typeof point === "number" && Number.isFinite(point));
  return typeof data.rating === "number" && Number.isFinite(data.rating)
    && typeof data.ratingChange === "number" && Number.isFinite(data.ratingChange)
    && isSeries(data.ratingTrend) && isSeries(data.satisfactionTrend);
}

function formatDateTime(date: Date) {
  return {
    date: new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(date),
    time: `${new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Jakarta",
    }).format(date)} WIB`,
  };
}

function getOrderTime(time: string) {
  return time.replace(/\s*WIB$/i, "");
}

function getOrderStatusTone(status: KitchenOrder["status"]) {
  if (status === "Baru") return "new";
  if (status === "Selesai") return "done";
  if (status === "Siap Diantar") return "ready";
  return "processing";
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

function getChartPath(values: number[]) {
  if (!values.length) return "";
  const width = 500;
  const top = 10;
  const height = 118;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : index * step;
    const y = top + (1 - Math.max(0, Math.min(value, 5)) / 5) * height;
    return `${index === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ");
}

function getChartPoints(values: number[]) {
  const width = 500;
  const top = 10;
  const height = 118;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((value, index) => ({
    x: values.length === 1 ? width / 2 : index * step,
    y: top + (1 - Math.max(0, Math.min(value, 5)) / 5) * height,
  }));
}

export default function DapurPage() {
  const [orders] = useKitchenOrders();
  const [inventory] = useKitchenInventory();
  const [evaluation, setEvaluation] = useState(defaultEvaluation);
  const [dateTime, setDateTime] = useState(() => formatDateTime(new Date()));
  const [chartPeriod, setChartPeriod] = useState<"Hari Ini" | "7 Hari Terakhir" | "30 Hari Terakhir">("7 Hari Terakhir");
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const updateClock = () => setDateTime(formatDateTime(new Date()));
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    function loadEvaluation(raw: string | null) {
      if (!raw) return;
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!isDashboardEvaluation(parsed)) {
          throw new Error("Format data evaluasi dapur tidak valid.");
        }
        setEvaluation(parsed);
      } catch (error) {
        console.error("Data evaluasi dapur gagal dimuat di dashboard.", error);
      }
    }

    loadEvaluation(window.localStorage.getItem(evaluationStorageKey));
    function syncEvaluation(event: StorageEvent) {
      if (event.key === evaluationStorageKey) loadEvaluation(event.newValue);
    }
    window.addEventListener("storage", syncEvaluation);
    return () => window.removeEventListener("storage", syncEvaluation);
  }, []);

  const visibleOrders = useMemo(
    () => [...orders].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)).slice(0, 5),
    [orders],
  );
  const activeOrders = orders.filter((order) => order.status !== "Selesai");
  const servedPortions = orders.reduce((total, order) => total + order.quantity, 0);
  const customersServed = new Set(orders.map((order) => order.customer)).size;
  const lowStockItems = useMemo(
    () => [...inventory].sort((a, b) => {
      const aStatus = getKitchenInventoryStatus(a);
      const bStatus = getKitchenInventoryStatus(b);
      const severity = { Habis: 0, Menipis: 1, Aman: 2 };
      return severity[aStatus] - severity[bStatus]
        || (a.quantity / Math.max(a.minQuantity, 1)) - (b.quantity / Math.max(b.minQuantity, 1));
    }).slice(0, 4),
    [inventory],
  );
  const bestSeller = useMemo(() => {
    const menuCounts = new Map<string, number>();
    for (const order of orders) {
      menuCounts.set(order.menu, (menuCounts.get(order.menu) ?? 0) + order.quantity);
    }
    return [...menuCounts.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  }, [orders]);
  const stockAlerts = lowStockItems.filter((item) => getKitchenInventoryStatus(item) !== "Aman");
  const series: ChartSeries = chartPeriod === "Hari Ini"
    ? { labels: ["Hari ini"], rating: [evaluation.rating], satisfaction: [evaluation.satisfactionTrend[6]] }
    : chartPeriod === "30 Hari Terakhir"
      ? {
        labels: Array.from({ length: 30 }, (_, index) => String(index + 1)),
        rating: Array.from({ length: 30 }, (_, index) => evaluation.ratingTrend[index % 7]),
        satisfaction: Array.from({ length: 30 }, (_, index) => evaluation.satisfactionTrend[index % 7]),
      }
      : { labels: weekDays, rating: evaluation.ratingTrend, satisfaction: evaluation.satisfactionTrend };
  const ratingPoints = getChartPoints(series.rating);
  const satisfactionPoints = getChartPoints(series.satisfaction);

  const metrics = [
    { value: String(orders.length), label: "Pesanan Hari Ini", change: `${activeOrders.length} masih berjalan`, icon: Package, tone: "green", href: "/dapur/pesanan-masuk" },
    { value: String(servedPortions), unit: "Porsi", label: "Menu Terlayani", change: `${orders.length} pesanan tercatat`, icon: Utensils, tone: "green", href: "/dapur/menu-harian" },
    { value: String(customersServed), unit: "Orang", label: "Karyawan Dilayani", change: "dari pesanan masuk", icon: Users, tone: "green", href: "/dapur/pesanan-masuk" },
    { value: evaluation.rating.toFixed(1), unit: "/ 5", label: "Rating Kepuasan", change: `${evaluation.ratingChange >= 0 ? "+" : ""}${evaluation.ratingChange.toFixed(1)}`, icon: Star, tone: "yellow", href: "/dapur/evaluasi-harian" },
  ];

  return (
    <main className="kitchen-dashboard kitchen-home-dashboard" id="beranda">
      <KitchenSidebar active="home" />

      <div className="kitchen-main kitchen-home-main">
        <header className="kitchen-home-header">
          <div className="kitchen-home-heading">
            <h1>Selamat Datang,<br />Tim Dapur FitBite!</h1>
            <p>Pantau pesanan, stok, dan evaluasi layanan hari ini.</p>
          </div>
          <div className="kitchen-home-topbar">
            <span className="kitchen-home-context"><CalendarDays size={16} /> {dateTime.date}</span>
            <span className="kitchen-home-context"><Clock3 size={16} /> {dateTime.time}</span>
            <div className="kitchen-home-popover-wrap">
              <button
                type="button"
                className="kitchen-profile"
                aria-label="Profil Dapur Pusat"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((open) => !open);
                }}
              >
                <span className="kitchen-avatar"><span aria-hidden="true">👨🏻‍🍳</span></span>
                <span className="kitchen-profile-name"><strong>Dapur Pusat</strong></span>
                <ChevronDown size={15} />
              </button>
              {profileOpen && (
                <div className="kitchen-home-profile-menu" role="region" aria-label="Menu profil dapur">
                  <strong>Dapur Pusat</strong>
                  <span>Tim operasional FitBite</span>
                  <Link href="/dapur/evaluasi-harian">Buka laporan dapur <ArrowRight size={14} /></Link>
                </div>
              )}
            </div>
          </div>
          <div className="kitchen-home-cat" aria-hidden="true">
            <Image
              src="/images/kitchen-dashboard-mascot.png"
              alt=""
              fill
              priority
              sizes="(max-width: 760px) 110px, (max-width: 1200px) 170px, 250px"
            />
          </div>
        </header>

        <section className="kitchen-home-metrics" aria-label="Ringkasan hari ini">
          {metrics.map(({ value, unit, label, change, icon: Icon, tone, href }) => (
            <Link className="kitchen-home-metric" href={href} key={label}>
              <span className={`kitchen-home-metric-icon ${tone}`}><Icon size={24} strokeWidth={2.2} /></span>
              <span className="kitchen-home-metric-copy">
                <small>{label}</small>
                <span className="kitchen-home-metric-value">
                  <strong>{value}</strong>
                  {unit && <span>{unit}</span>}
                  <em><ArrowUpRight size={14} /> {change}</em>
                </span>
              </span>
              <svg className="kitchen-home-sparkline" viewBox="0 0 160 36" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 31 C20 31 25 29 38 30 S57 23 72 26 S94 14 112 20 S138 10 160 4" />
              </svg>
            </Link>
          ))}
        </section>

        <div className="kitchen-home-panels">
          <section className="kitchen-home-panel kitchen-home-orders" aria-labelledby="kitchen-orders-title">
            <div className="kitchen-home-panel-heading">
              <h2 id="kitchen-orders-title">Pesanan Terbaru <span className="kitchen-home-live"><i /> Live</span></h2>
              <Link href="/dapur/pesanan-masuk">Lihat Semua <ArrowRight size={15} /></Link>
            </div>
            {visibleOrders.length ? (
              <ul className="kitchen-home-orders-list">
                {visibleOrders.map((order) => (
                  <li key={order.id}>
                    <span className="kitchen-home-order-icon"><Building2 size={20} /></span>
                    <span className="kitchen-home-order-copy">
                      <strong>{order.customer}</strong>
                      <small>{order.quantity} Porsi · {order.menu}</small>
                    </span>
                    <time>{getOrderTime(order.time)}</time>
                    <span className={`kitchen-home-order-status ${getOrderStatusTone(order.status)}`}>{order.status}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="kitchen-home-empty">Belum ada pesanan masuk.</p>}
          </section>

          <section className="kitchen-home-panel kitchen-home-stock" aria-labelledby="kitchen-stock-title">
            <div className="kitchen-home-panel-heading">
              <h2 id="kitchen-stock-title"><AlertTriangle size={20} /> Stok Bahan</h2>
              <Link href="/dapur/stok-bahan">Lihat Detail <ArrowRight size={15} /></Link>
            </div>
            {lowStockItems.length ? (
              <ul className="kitchen-home-stock-list">
                {lowStockItems.map((item) => {
                  const status = getKitchenInventoryStatus(item);
                  const tone = status === "Habis" ? "danger" : status === "Menipis" ? "warning" : "safe";
                  const level = Math.min(100, item.minQuantity > 0 ? Math.round((item.quantity / (item.minQuantity * 2)) * 100) : 100);
                  return (
                    <li key={item.id}>
                      <span className="kitchen-home-stock-emoji" aria-hidden="true">{item.emoji}</span>
                      <strong>{item.name}</strong>
                      <span className="kitchen-home-stock-amount">Sisa {item.quantity} {item.unit.toLowerCase()}</span>
                      <span className={`kitchen-home-stock-bar ${tone}`}><span style={{ width: `${level}%` }} /></span>
                      <span className={`kitchen-home-stock-status ${tone}`}>{status === "Habis" ? "Habis" : status === "Menipis" ? "Perlu Restok" : "Aman"}</span>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="kitchen-home-empty">Belum ada data stok.</p>}
          </section>

          <section className="kitchen-home-panel kitchen-home-evaluation" aria-labelledby="kitchen-evaluation-title">
            <div className="kitchen-home-panel-heading">
              <h2 id="kitchen-evaluation-title"><ChartNoAxesColumnIncreasing size={20} /> Grafik Evaluasi Layanan</h2>
              <label className="kitchen-home-range">
                <span className="kitchen-visually-hidden">Periode grafik</span>
                <select value={chartPeriod} onChange={(event) => setChartPeriod(event.target.value as typeof chartPeriod)}>
                  <option>7 Hari Terakhir</option>
                  <option>Hari Ini</option>
                  <option>30 Hari Terakhir</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
            </div>
            <div className="kitchen-home-chart-legend">
              <span><i className="satisfaction" /> Kepuasan Karyawan</span>
              <span><i className="punctuality" /> Ketepatan Waktu</span>
            </div>
            <div className="kitchen-home-chart-layout">
              <div className="kitchen-home-chart">
                <div className="kitchen-home-y-labels"><span>5.0</span><span>4.5</span><span>4.0</span><span>3.5</span><span>3.0</span></div>
                <div className="kitchen-home-chart-plot">
                  <svg viewBox="0 0 500 140" preserveAspectRatio="none" role="img" aria-label={`Grafik evaluasi layanan: ${chartPeriod}`}>
                    <path className="kitchen-home-chart-grid" d="M0 8H500 M0 38H500 M0 68H500 M0 98H500 M0 128H500" />
                    <path className="kitchen-home-chart-line satisfaction" d={getChartPath(series.rating)} />
                    <path className="kitchen-home-chart-line punctuality" d={getChartPath(series.satisfaction)} />
                    <g className="kitchen-home-chart-dots satisfaction">
                      {ratingPoints.map((point, index) => <circle key={`rating-${index}`} cx={point.x} cy={point.y} r="4" />)}
                    </g>
                    <g className="kitchen-home-chart-dots punctuality">
                      {satisfactionPoints.map((point, index) => <circle key={`satisfaction-${index}`} cx={point.x} cy={point.y} r="4" />)}
                    </g>
                  </svg>
                  <div className="kitchen-home-x-labels">
                    {series.labels
                      .map((label, index) => ({ label, index }))
                      .filter(({ index }) => series.labels.length <= 7 || index % 5 === 0 || index === series.labels.length - 1)
                      .map(({ label, index }) => <span key={`${label}-${index}`}>{label}</span>)}
                  </div>
                </div>
              </div>
              <aside className="kitchen-home-rating">
                <span className="kitchen-home-rating-icon"><ThumbsUp size={33} /></span>
                <strong>{evaluation.rating.toFixed(1)} <small>/ 5</small></strong>
                <span>Kepuasan Rata-rata</span>
                <em><ArrowUpRight size={14} /> {evaluation.ratingChange >= 0 ? "+" : ""}{evaluation.ratingChange.toFixed(1)}</em>
              </aside>
            </div>
          </section>

          <section className="kitchen-home-panel kitchen-home-summary" aria-labelledby="kitchen-summary-title">
            <div className="kitchen-home-panel-heading">
              <h2 id="kitchen-summary-title"><ChartNoAxesColumnIncreasing size={20} /> Ringkasan Hari Ini</h2>
              <Link href="/dapur/evaluasi-harian">Lihat Laporan <ArrowRight size={15} /></Link>
            </div>
            <p className="kitchen-home-summary-label">Menu terlaris hari ini:</p>
            {bestSeller ? (
              <div className="kitchen-home-summary-content">
                <article className="kitchen-home-best-seller">
                  <div className="kitchen-home-best-seller-image">
                    <Image src={getMenuImage(bestSeller[0])} alt={bestSeller[0]} fill sizes="120px" />
                  </div>
                  <div><strong>{bestSeller[0]}</strong><span>{bestSeller[1]} porsi</span></div>
                  <Star size={17} fill="currentColor" />
                </article>
                <div className="kitchen-home-success">
                  <CheckCircle2 size={34} fill="currentColor" />
                  <strong>{activeOrders.length ? `${activeOrders.length} pesanan sedang berjalan` : "Semua pesanan selesai!"}</strong>
                </div>
              </div>
            ) : <p className="kitchen-home-empty">Ringkasan akan tampil setelah ada pesanan.</p>}
          </section>
        </div>
      </div>
    </main>
  );
}
