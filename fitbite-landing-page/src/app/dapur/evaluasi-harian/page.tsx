"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChartNoAxesColumnIncreasing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Heart,
  MessageCircle,
  Pencil,
  Save,
  Settings2,
  Star,
  ThumbsUp,
  UserRound,
  X,
} from "lucide-react";
import KitchenSidebar from "../_components/KitchenSidebar";
import "../dapur.scss";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";

type CustomerReview = {
  id: string;
  name: string;
  comment: string;
  rating: number;
  time: string;
  reply?: string | null;
};

type TeamChecks = {
  quality: boolean;
  portion: boolean;
  cleanliness: boolean;
};

type EvaluationData = {
  rating: number;
  ratingChange: number;
  totalReviews: number;
  reviewChange: number;
  satisfaction: number;
  satisfactionChange: number;
  favoriteMenu: string;
  favoriteRating: number;
  favoriteReviews: number;
  ratingTrend: number[];
  satisfactionTrend: number[];
  teamChecks: TeamChecks;
  dailyNote: string;
};

type EvaluationSettings = Omit<EvaluationData, "teamChecks" | "dailyNote">;

const storageKey = "fitbite-dapur-evaluasi-v1";

const initialEvaluation: EvaluationData = {
  rating: 4.8,
  ratingChange: 0.1,
  totalReviews: 128,
  reviewChange: 12,
  satisfaction: 96,
  satisfactionChange: 2,
  favoriteMenu: "Chicken Bowl",
  favoriteRating: 4.9,
  favoriteReviews: 72,
  ratingTrend: [3.6, 4.2, 4.3, 4.25, 4.55, 4.7, 4.8],
  satisfactionTrend: [2.9, 3.6, 3.3, 3.7, 4.0, 4.05, 4.2],
  teamChecks: { quality: true, portion: true, cleanliness: true },
  dailyNote: "Menu Chicken Bowl mendapatkan banyak ulasan positif dari karyawan.",
};

const teamItems: { key: keyof TeamChecks; label: string }[] = [
  { key: "quality", label: "Makanan sesuai standar kualitas" },
  { key: "portion", label: "Porsi sesuai permintaan" },
  { key: "cleanliness", label: "Kebersihan dapur terjaga" },
];

const dayLabels = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function isEvaluationData(value: unknown): value is EvaluationData {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Record<string, unknown>;
  const isNumber = (field: unknown) => typeof field === "number" && Number.isFinite(field);
  const isSeries = (field: unknown) => Array.isArray(field) && field.length === 7 && field.every(isNumber);
  const checks = data.teamChecks as Record<string, unknown> | null;

  return isNumber(data.rating)
    && isNumber(data.ratingChange)
    && isNumber(data.totalReviews)
    && isNumber(data.reviewChange)
    && isNumber(data.satisfaction)
    && isNumber(data.satisfactionChange)
    && typeof data.favoriteMenu === "string"
    && isNumber(data.favoriteRating)
    && isNumber(data.favoriteReviews)
    && isSeries(data.ratingTrend)
    && isSeries(data.satisfactionTrend)
    && typeof data.dailyNote === "string"
    && typeof checks?.quality === "boolean"
    && typeof checks.portion === "boolean"
    && typeof checks.cleanliness === "boolean";
}

function makeSettings(data: EvaluationData): EvaluationSettings {
  return {
    rating: data.rating,
    ratingChange: data.ratingChange,
    totalReviews: data.totalReviews,
    reviewChange: data.reviewChange,
    satisfaction: data.satisfaction,
    satisfactionChange: data.satisfactionChange,
    favoriteMenu: data.favoriteMenu,
    favoriteRating: data.favoriteRating,
    favoriteReviews: data.favoriteReviews,
    ratingTrend: [...data.ratingTrend],
    satisfactionTrend: [...data.satisfactionTrend],
  };
}

function chartPoints(values: number[]) {
  const startX = 36;
  const endX = 478;
  const top = 14;
  const bottom = 164;
  const max = Math.max(values.length - 1, 1);
  return values.map((value, index) => ({
    x: startX + ((endX - startX) * index) / max,
    y: bottom - (Math.max(0, Math.min(5, value)) / 5) * (bottom - top),
  }));
}

function getFavoriteMenuImage(menu: string) {
  const name = menu.toLocaleLowerCase("id");
  if (name.includes("salmon") || name.includes("ikan")) return "/images/menu-salmon.jpg";
  if (name.includes("tempe") || name.includes("tahu")) return "/images/menu-tempe.jpg";
  if (name.includes("salad")) return "/images/menu-salad.jpg";
  if (name.includes("oatmeal")) return "/images/menu-oatmeal.jpg";
  if (name.includes("kari")) return "/images/menu-ayam-kari.jpg";
  return "/images/menu-ayam-panggang.jpg";
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="evaluation-stars" aria-label={`Rating ${rating} dari 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={15}
          fill={index + 0.5 <= rating ? "currentColor" : "none"}
          className={index + 1 <= rating ? "is-full" : index + 0.5 <= rating ? "is-half" : ""}
        />
      ))}
    </span>
  );
}

export default function EvaluasiHarianPage() {
  const [evaluation, setEvaluation] = useState<EvaluationData>(initialEvaluation);
  const [customerReviews, setCustomerReviews] = useState<CustomerReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [replyFeatureAvailable, setReplyFeatureAvailable] = useState<boolean | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [savingReplyId, setSavingReplyId] = useState<string | null>(null);
  const [reviewMessage, setReviewMessage] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);
  const [period, setPeriod] = useState("7 Hari Terakhir");
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<EvaluationSettings>(() => makeSettings(initialEvaluation));

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (!isEvaluationData(parsed)) throw new Error("Format data evaluasi dapur tidak valid.");
        setEvaluation(parsed);
      }
    } catch (error) {
      console.error("Data evaluasi dapur gagal dimuat dari penyimpanan lokal.", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(evaluation));
    } catch (error) {
      console.error("Perubahan evaluasi dapur gagal disimpan.", error);
    }
  }, [evaluation, isLoaded]);

  useEffect(() => {
    let active = true;

    async function loadCustomerReviews() {
      const { data: reviewRows, error } = await supabase
        .from("reviews")
        .select("id, customer_name, comment, rating, created_at")
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) {
        reportBackendError("Ulasan karyawan gagal dimuat", error);
        setReviewMessage("Ulasan karyawan gagal dimuat. Coba muat ulang halaman.");
        setReviewsLoading(false);
        return;
      }

      const rows = reviewRows ?? [];
      const replyRows = rows.length
        ? await supabase.from("review_replies").select("review_id, reply").in("review_id", rows.map((row) => row.id))
        : { data: [], error: null };
      if (!active) return;
      if (replyRows.error) {
        if (replyRows.error.code === "42P01" || replyRows.error.code === "PGRST205") {
          setReplyFeatureAvailable(false);
          setReviewMessage("Fitur balasan belum aktif. Jalankan migrasi review_replies di Supabase.");
        } else {
          reportBackendError("Balasan ulasan gagal dimuat", replyRows.error);
          setReviewMessage("Ulasan berhasil dimuat, tetapi balasan belum dapat ditampilkan.");
        }
      } else {
        setReplyFeatureAvailable(true);
        setReviewMessage("");
      }

      const replies = new Map((replyRows.data ?? []).map((reply) => [reply.review_id, reply.reply]));
      const reviews: CustomerReview[] = rows.map((row) => ({
        id: row.id,
        name: row.customer_name || "Karyawan",
        comment: row.comment,
        rating: Number(row.rating),
        time: new Intl.DateTimeFormat("id-ID", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Jakarta",
        }).format(new Date(row.created_at)),
        reply: replies.get(row.id) ?? null,
      }));
      setCustomerReviews(reviews);
      setEvaluation((current) => ({
        ...current,
        totalReviews: reviews.length,
        rating: reviews.length
          ? Math.round((reviews.reduce((total, review) => total + review.rating, 0) / reviews.length) * 10) / 10
          : 0,
      }));
      setReviewsLoading(false);
    }

    void loadCustomerReviews();
    const channel = supabase
      .channel("kitchen-customer-reviews")
      .on("postgres_changes", { event: "*", schema: "public", table: "reviews" }, () => void loadCustomerReviews())
      .on("postgres_changes", { event: "*", schema: "public", table: "review_replies" }, () => void loadCustomerReviews())
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          reportBackendError("Koneksi realtime ulasan gagal", new Error(status));
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const chartSeries = useMemo(() => {
    if (period === "Hari Ini") {
      return {
        labels: ["Hari ini"],
        rating: [evaluation.rating],
        satisfaction: [evaluation.satisfaction / 20],
      };
    }
    if (period === "30 Hari Terakhir") {
      return {
        labels: Array.from({ length: 30 }, (_, index) => String(index + 1)),
        rating: Array.from({ length: 30 }, (_, index) => evaluation.ratingTrend[index % 7]),
        satisfaction: Array.from({ length: 30 }, (_, index) => evaluation.satisfactionTrend[index % 7]),
      };
    }
    return {
      labels: dayLabels,
      rating: evaluation.ratingTrend,
      satisfaction: evaluation.satisfactionTrend,
    };
  }, [evaluation, period]);

  const ratingPoints = chartPoints(chartSeries.rating);
  const satisfactionPoints = chartPoints(chartSeries.satisfaction);
  const visibleReviews = showAllReviews ? customerReviews : customerReviews.slice(0, 3);

  function openSettings() {
    setSettings(makeSettings(evaluation));
    setSettingsOpen(true);
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEvaluation((current) => ({ ...current, ...settings }));
    setSettingsOpen(false);
  }

  async function saveReviewReply(event: FormEvent<HTMLFormElement>, review: CustomerReview) {
    event.preventDefault();
    const reply = (replyDrafts[review.id] ?? "").trim();
    if (!reply) return;
    setSavingReplyId(review.id);
    setReviewMessage("");

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      reportBackendError("Sesi pengguna dapur tidak valid untuk membalas ulasan", userError);
      setReviewMessage("Balasan belum terkirim. Silakan masuk kembali.");
      setSavingReplyId(null);
      return;
    }

    const { error } = await supabase.from("review_replies").upsert({
      review_id: review.id,
      responder_id: userData.user.id,
      reply,
      updated_at: new Date().toISOString(),
    }, { onConflict: "review_id" });
    setSavingReplyId(null);
    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") {
        setReplyFeatureAvailable(false);
        setReviewMessage("Fitur balasan belum aktif. Jalankan migrasi review_replies di Supabase.");
      } else {
        reportBackendError("Balasan ulasan gagal disimpan", error);
        setReviewMessage("Balasan belum terkirim. Coba lagi.");
      }
      return;
    }

    setReplyFeatureAvailable(true);
    setCustomerReviews((current) => current.map((item) => item.id === review.id ? { ...item, reply } : item));
    setReplyingReviewId(null);
  }

  function toggleTeamCheck(key: keyof TeamChecks) {
    setEvaluation((current) => ({
      ...current,
      teamChecks: { ...current.teamChecks, [key]: !current.teamChecks[key] },
    }));
  }

  return (
    <main className="kitchen-dashboard kitchen-management evaluation-page">
      <KitchenSidebar active="evaluation" />
      <div className="kitchen-main kitchen-management-main evaluation-main">
        <header className="stock-hero evaluation-hero">
          <nav className="stock-breadcrumb" aria-label="Breadcrumb">
            <Link href="/dapur">Dashboard</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span aria-current="page">Evaluasi Harian</span>
          </nav>
          <div className="stock-hero-profile">
            <span className="stock-hero-avatar"><UserRound size={17} /></span>
            <span className="stock-hero-profile-copy"><strong>Chef Budi</strong><small>Dapur</small></span>
            <ChevronDown size={14} className="stock-hero-chevron" aria-hidden="true" />
          </div>
          <Image
            className="stock-hero-cat evaluation-hero-cat"
            src="/images/evaluation-chef-cat-star.png"
            alt=""
            width={1134}
            height={768}
            priority
          />
          <div className="stock-hero-title">
            <h1>Evaluasi Harian</h1>
            <p>Lihat ulasan karyawan dan evaluasi kinerja dapur hari ini.</p>
          </div>
          <button type="button" className="evaluation-settings-button" onClick={openSettings}>
            <Settings2 size={16} /> Atur Ringkasan
          </button>
          <div className="evaluation-hero-note">Terus berikan yang terbaik,<br />Chef! ♡</div>
        </header>

        <section className="evaluation-metrics" aria-label="Ringkasan evaluasi">
          <article className="evaluation-metric">
            <span className="evaluation-metric-icon star"><Star size={35} fill="currentColor" /></span>
            <div className="evaluation-metric-copy">
              <span>Rating Rata-Rata</span>
              <strong>{evaluation.rating.toFixed(1)} <small>/ 5</small> <em>↑ +{evaluation.ratingChange.toFixed(1)}</em></strong>
              <small>dari kemarin</small>
            </div>
          </article>
          <article className="evaluation-metric">
            <span className="evaluation-metric-icon reviews"><MessageCircle size={34} fill="currentColor" /></span>
            <div className="evaluation-metric-copy">
              <span>Total Ulasan</span>
              <strong>{evaluation.totalReviews} <em>↑ +{evaluation.reviewChange}</em></strong>
              <small>dari kemarin</small>
            </div>
          </article>
          <article className="evaluation-metric">
            <span className="evaluation-metric-icon satisfaction"><ThumbsUp size={34} fill="currentColor" /></span>
            <div className="evaluation-metric-copy">
              <span>Tingkat Kepuasan</span>
              <strong>{evaluation.satisfaction}% <em>↑ +{evaluation.satisfactionChange}%</em></strong>
              <small>dari kemarin</small>
            </div>
          </article>
          <article className="evaluation-metric">
            <span className="evaluation-metric-icon favorite"><Heart size={36} fill="currentColor" /></span>
            <div className="evaluation-metric-copy">
              <span>Menu Favorit Karyawan</span>
              <strong className="evaluation-favorite-name">{evaluation.favoriteMenu}</strong>
              <small>{evaluation.favoriteReviews} ulasan</small>
            </div>
          </article>
        </section>

        <div className="evaluation-content-grid">
          <section className="evaluation-card evaluation-chart-card" aria-labelledby="evaluation-chart-title">
            <div className="evaluation-card-heading">
              <h2 id="evaluation-chart-title"><ChartNoAxesColumnIncreasing size={23} /> Statistik Evaluasi</h2>
              <label className="evaluation-period">
                <span className="kitchen-visually-hidden">Rentang statistik</span>
                <select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Rentang statistik evaluasi">
                  <option>Hari Ini</option>
                  <option>7 Hari Terakhir</option>
                  <option>30 Hari Terakhir</option>
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
            <div className="evaluation-chart-legend">
              <span><i className="rating-dot" /> Rating</span>
              <span><i className="satisfaction-dot" /> Kepuasan</span>
            </div>
            <div className="evaluation-chart">
              <svg viewBox="0 0 500 205" role="img" aria-label={`Grafik rating dan kepuasan ${period.toLocaleLowerCase("id")}`}>
                {[0, 1, 2, 3, 4, 5].map((value) => {
                  const y = 164 - (value / 5) * 150;
                  return (
                    <g key={value}>
                      <line x1="36" x2="478" y1={y} y2={y} className="evaluation-grid-line" />
                      <text x="16" y={y + 4} className="evaluation-axis-label">{value}</text>
                    </g>
                  );
                })}
                {chartSeries.labels.map((label, index) => {
                  const x = chartSeries.labels.length === 1 ? 257 : 36 + (442 * index) / (chartSeries.labels.length - 1);
                  return (
                    <g key={`${label}-${index}`}>
                      {(period !== "30 Hari Terakhir" || index % 5 === 0 || index === 29) && (
                        <line x1={x} x2={x} y1="14" y2="164" className="evaluation-grid-line vertical" />
                      )}
                      {(period !== "30 Hari Terakhir" || index % 5 === 0 || index === 29) && (
                        <text x={x} y="190" textAnchor="middle" className="evaluation-axis-label">
                          {period === "30 Hari Terakhir" ? (index === 29 ? "30" : label) : label}
                        </text>
                      )}
                    </g>
                  );
                })}
                <polyline points={ratingPoints.map(({ x, y }) => `${x},${y}`).join(" ")} className="evaluation-line rating-line" />
                <polyline points={satisfactionPoints.map(({ x, y }) => `${x},${y}`).join(" ")} className="evaluation-line satisfaction-line" />
                {ratingPoints.map(({ x, y }, index) => <circle key={`rating-${index}`} cx={x} cy={y} r="4" className="evaluation-point rating-point" />)}
                {satisfactionPoints.map(({ x, y }, index) => <circle key={`satisfaction-${index}`} cx={x} cy={y} r="4" className="evaluation-point satisfaction-point" />)}
              </svg>
            </div>
          </section>

          <section className="evaluation-card evaluation-reviews-card" id="ulasan" aria-labelledby="evaluation-reviews-title">
            <div className="evaluation-card-heading">
              <h2 id="evaluation-reviews-title"><MessageCircle size={22} /> Ulasan Karyawan Terbaru</h2>
              <div className="evaluation-review-heading-actions">
                <button type="button" className="evaluation-see-all" onClick={() => setShowAllReviews((show) => !show)}>
                  {showAllReviews ? "Ringkas" : "Lihat Semua"} <ArrowRight size={14} />
                </button>
              </div>
            </div>
            <div className="evaluation-review-list">
              {reviewMessage && <p className="evaluation-review-message" role="status">{reviewMessage}</p>}
              {reviewsLoading && <p className="evaluation-empty-reviews">Memuat ulasan karyawan...</p>}
              {visibleReviews.map((review) => (
                <article className="evaluation-review" key={review.id}>
                  <div className="evaluation-review-avatar">
                    <span aria-hidden="true">
                      {review.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toLocaleUpperCase("id")).join("") || "K"}
                    </span>
                  </div>
                  <div className="evaluation-review-copy">
                    <div className="evaluation-review-topline">
                      <strong>{review.name}</strong>
                      <RatingStars rating={review.rating} />
                    </div>
                    <p>{review.comment}</p>
                    {review.reply && (
                      <div className="evaluation-review-reply">
                        <strong>Balasan Dapur</strong>
                        <p>{review.reply}</p>
                      </div>
                    )}
                    {replyFeatureAvailable === true && replyingReviewId === review.id ? (
                      <form className="evaluation-reply-form" onSubmit={(event) => void saveReviewReply(event, review)}>
                        <label htmlFor={`review-reply-${review.id}`}>Balas ulasan karyawan</label>
                        <textarea
                          id={`review-reply-${review.id}`}
                          value={replyDrafts[review.id] ?? review.reply ?? ""}
                          onChange={(event) => setReplyDrafts((drafts) => ({ ...drafts, [review.id]: event.target.value }))}
                          maxLength={1000}
                          rows={3}
                          required
                        />
                        <div>
                          <button type="button" onClick={() => setReplyingReviewId(null)}>Batal</button>
                          <button type="submit" disabled={savingReplyId === review.id}>
                            {savingReplyId === review.id ? "Mengirim..." : review.reply ? "Simpan Balasan" : "Kirim Balasan"}
                          </button>
                        </div>
                      </form>
                    ) : replyFeatureAvailable === true ? (
                      <button
                        type="button"
                        className="evaluation-reply-toggle"
                        onClick={() => {
                          setReplyDrafts((drafts) => ({ ...drafts, [review.id]: review.reply ?? "" }));
                          setReplyingReviewId(review.id);
                        }}
                      >
                        {review.reply ? "Ubah balasan" : "Balas ulasan"}
                      </button>
                    ) : null}
                  </div>
                  <time>{review.time}</time>
                </article>
              ))}
              {!reviewsLoading && visibleReviews.length === 0 && <p className="evaluation-empty-reviews">Belum ada ulasan dari karyawan.</p>}
            </div>
          </section>

          <section className="evaluation-card evaluation-team-card" aria-labelledby="evaluation-team-title">
            <div className="evaluation-card-heading">
              <h2 id="evaluation-team-title"><CheckCircle2 size={22} /> Evaluasi Tim Dapur</h2>
            </div>
            <div className="evaluation-team-layout">
              <div className="evaluation-checklist">
                {teamItems.map(({ key, label }) => (
                  <label className="evaluation-check-item" key={key}>
                    <input type="checkbox" checked={evaluation.teamChecks[key]} onChange={() => toggleTeamCheck(key)} />
                    <span className="evaluation-custom-check"><Check size={14} /></span>
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <label className="evaluation-note">
                <span><Pencil size={15} /> Catatan Hari Ini</span>
                <textarea
                  value={evaluation.dailyNote}
                  onChange={(event) => setEvaluation((current) => ({ ...current, dailyNote: event.target.value }))}
                  rows={3}
                  maxLength={240}
                  aria-label="Catatan evaluasi hari ini"
                />
                <small>- Chef Budi</small>
              </label>
            </div>
          </section>

          <section className="evaluation-card evaluation-favorite-card" aria-labelledby="evaluation-favorite-title">
            <div className="evaluation-card-heading">
              <h2 id="evaluation-favorite-title"><Star size={22} /> Menu dengan Rating Terbaik</h2>
              <button type="button" className="evaluation-see-all" onClick={openSettings}>Atur Menu <ArrowRight size={14} /></button>
            </div>
            <div className="evaluation-favorite-content">
              <div className="evaluation-favorite-image">
                <Image src={getFavoriteMenuImage(evaluation.favoriteMenu)} alt={evaluation.favoriteMenu} fill sizes="160px" />
              </div>
              <div className="evaluation-favorite-details">
                <strong>{evaluation.favoriteMenu}</strong>
                <span><RatingStars rating={evaluation.favoriteRating} /> <small>{evaluation.favoriteRating.toFixed(1)} / 5</small></span>
                <small>({evaluation.favoriteReviews} ulasan)</small>
              </div>
              <div className="evaluation-favorite-note"><Heart size={30} /><span>Pilihan Favorit<br />Karyawan!</span></div>
            </div>
          </section>
        </div>
      </div>

      {settingsOpen && (
        <div className="kitchen-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSettingsOpen(false);
        }}>
          <section className="kitchen-modal evaluation-settings-modal" role="dialog" aria-modal="true" aria-labelledby="evaluation-settings-title">
            <div className="kitchen-modal-heading">
              <div><span>PENGATURAN EVALUASI</span><h2 id="evaluation-settings-title">Atur Ringkasan & Grafik</h2></div>
              <button type="button" className="kitchen-modal-close" onClick={() => setSettingsOpen(false)} aria-label="Tutup pengaturan"><X size={19} /></button>
            </div>
            <form className="evaluation-settings-form" onSubmit={saveSettings}>
              <label>Rating rata-rata
                <input type="number" min="0" max="5" step="0.1" value={settings.rating} onChange={(event) => setSettings({ ...settings, rating: Number(event.target.value) })} required />
              </label>
              <label>Perubahan rating
                <input type="number" min="0" max="5" step="0.1" value={settings.ratingChange} onChange={(event) => setSettings({ ...settings, ratingChange: Number(event.target.value) })} required />
              </label>
              <label>Total ulasan
                <input type="number" min="0" step="1" value={settings.totalReviews} onChange={(event) => setSettings({ ...settings, totalReviews: Number(event.target.value) })} required />
              </label>
              <label>Perubahan ulasan
                <input type="number" min="0" step="1" value={settings.reviewChange} onChange={(event) => setSettings({ ...settings, reviewChange: Number(event.target.value) })} required />
              </label>
              <label>Tingkat kepuasan (%)
                <input type="number" min="0" max="100" step="1" value={settings.satisfaction} onChange={(event) => setSettings({ ...settings, satisfaction: Number(event.target.value) })} required />
              </label>
              <label>Perubahan kepuasan (%)
                <input type="number" min="0" max="100" step="1" value={settings.satisfactionChange} onChange={(event) => setSettings({ ...settings, satisfactionChange: Number(event.target.value) })} required />
              </label>
              <label className="evaluation-settings-wide">Menu favorit karyawan
                <input maxLength={60} value={settings.favoriteMenu} onChange={(event) => setSettings({ ...settings, favoriteMenu: event.target.value })} required />
              </label>
              <label>Rating menu favorit
                <input type="number" min="0" max="5" step="0.1" value={settings.favoriteRating} onChange={(event) => setSettings({ ...settings, favoriteRating: Number(event.target.value) })} required />
              </label>
              <label>Jumlah ulasan menu
                <input type="number" min="0" step="1" value={settings.favoriteReviews} onChange={(event) => setSettings({ ...settings, favoriteReviews: Number(event.target.value) })} required />
              </label>
              <fieldset className="evaluation-trend-editor evaluation-settings-wide">
                <legend>Grafik rating dan kepuasan (7 hari)</legend>
                <div className="evaluation-trend-grid">
                  {dayLabels.map((day, index) => (
                    <div key={day}>
                      <strong>{day}</strong>
                      <label>Rating
                        <input type="number" min="0" max="5" step="0.1" value={settings.ratingTrend[index]} onChange={(event) => {
                          const ratingTrend = [...settings.ratingTrend];
                          ratingTrend[index] = Number(event.target.value);
                          setSettings({ ...settings, ratingTrend });
                        }} />
                      </label>
                      <label>Kepuasan
                        <input type="number" min="0" max="5" step="0.1" value={settings.satisfactionTrend[index]} onChange={(event) => {
                          const satisfactionTrend = [...settings.satisfactionTrend];
                          satisfactionTrend[index] = Number(event.target.value);
                          setSettings({ ...settings, satisfactionTrend });
                        }} />
                      </label>
                    </div>
                  ))}
                </div>
              </fieldset>
              <div className="kitchen-form-actions evaluation-settings-wide">
                <button type="button" className="kitchen-cancel-button" onClick={() => setSettingsOpen(false)}>Batal</button>
                <button type="submit" className="kitchen-primary-button"><Save size={16} /> Simpan Pengaturan</button>
              </div>
            </form>
          </section>
        </div>
      )}

    </main>
  );
}
