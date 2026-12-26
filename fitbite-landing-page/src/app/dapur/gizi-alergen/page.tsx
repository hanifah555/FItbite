"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";
import {
  AlertCircle,
  ChartNoAxesColumnIncreasing,
  Dumbbell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Info,
  Leaf,
  Lightbulb,
  Pencil,
  ShieldCheck,
  Utensils,
  UserRound,
  X,
} from "lucide-react";
import KitchenSidebar from "../_components/KitchenSidebar";
import { type KitchenMenuItem } from "../_components/menu-data";
import { useKitchenMenus } from "../_components/useKitchenMenus";
import "../dapur.scss";

type NutritionForm = {
  calories: string;
  protein: string;
  fat: string;
  carbs: string;
  allergens: string;
};

type AllergenType = {
  id: string;
  label: string;
  icon: string;
  aliases: string[];
};

const allergenTypes: AllergenType[] = [
  { id: "telur", label: "Telur", icon: "🥚", aliases: ["telur"] },
  { id: "susu", label: "Susu", icon: "🥛", aliases: ["susu", "dairy"] },
  { id: "kacang", label: "Kacang Tanah", icon: "🥜", aliases: ["kacang", "peanut"] },
  { id: "gluten", label: "Gluten", icon: "🌾", aliases: ["gluten", "gandum"] },
  { id: "udang", label: "Udang", icon: "🦐", aliases: ["udang", "shrimp"] },
  { id: "ikan", label: "Ikan", icon: "🐟", aliases: ["ikan", "fish"] },
];

const nutritionTips = [
  "Pastikan asupan protein cukup untuk pertumbuhan si kecil.",
  "Konsumsi sayur dan buah setiap hari.",
  "Perhatikan alergi makanan untuk keamanan pelanggan.",
];

const chartColors = ["#258d4d", "#8bcf67", "#b8d86a", "#ffc43b"];
const nutrientKeys = ["calories", "protein", "carbs", "fat"] as const;
const nutrientMax: Record<(typeof nutrientKeys)[number], number> = {
  calories: 500,
  protein: 50,
  carbs: 65,
  fat: 25,
};

function makeNutritionForm(item: KitchenMenuItem): NutritionForm {
  return {
    calories: String(item.calories),
    protein: String(item.protein),
    fat: String(item.fat),
    carbs: String(item.carbs),
    allergens: item.allergens.join(", "),
  };
}

function hasAllergen(item: KitchenMenuItem, allergen: AllergenType) {
  return item.allergens.some((itemAllergen) => {
    const value = itemAllergen.toLocaleLowerCase("id");
    return allergen.aliases.some((alias) => value.includes(alias));
  });
}

function getMenuShortName(name: string) {
  return name
    .replace("Nasi Merah ", "")
    .replace("Panggang ", "")
    .replace("Segar", "")
    .split(" ")
    .slice(0, 2)
    .join(" ");
}

export default function GiziAlergenPage() {
  const [menuItems, setMenuItems] = useKitchenMenus();
  const [editingItem, setEditingItem] = useState<KitchenMenuItem | null>(null);
  const [form, setForm] = useState<NutritionForm | null>(null);
  const [chartFilter, setChartFilter] = useState("all");
  const [chartPage, setChartPage] = useState(0);
  const [selectedAllergen, setSelectedAllergen] = useState<string | null>(null);
  const [showAllergenDetails, setShowAllergenDetails] = useState(false);
  const [showAllTips, setShowAllTips] = useState(false);
  const [selectedMenuId, setSelectedMenuId] = useState("");

  const filteredMenuItems = useMemo(() => menuItems.filter((item) => {
    if (!selectedAllergen) return true;
    const allergen = allergenTypes.find((type) => type.id === selectedAllergen);
    return allergen ? hasAllergen(item, allergen) : true;
  }), [menuItems, selectedAllergen]);

  const chartItems = useMemo(() => {
    if (chartFilter === "all") return menuItems;
    if (chartFilter === "Makanan" || chartFilter === "Buah" || chartFilter === "Minuman") {
      return menuItems.filter((item) => item.category === chartFilter);
    }
    return menuItems.filter((item) => item.id === chartFilter);
  }, [chartFilter, menuItems]);

  const selectedMenu = filteredMenuItems.find((item) => item.id === selectedMenuId) ?? filteredMenuItems[0];
  const average = (key: "calories" | "protein" | "fat") => menuItems.length === 0
    ? 0
    : menuItems.reduce((sum, item) => sum + item[key], 0) / menuItems.length;

  function openEditForm(item: KitchenMenuItem) {
    setEditingItem(item);
    setForm(makeNutritionForm(item));
  }

  function saveNutrition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem || !form) return;

    setMenuItems((currentItems) => currentItems.map((item) =>
      item.id === editingItem.id
        ? {
          ...item,
          calories: Number(form.calories),
          protein: Number(form.protein),
          fat: Number(form.fat),
          carbs: Number(form.carbs),
          allergens: form.allergens.split(",").map((allergen) => allergen.trim()).filter(Boolean),
        }
        : item,
    ));
    setEditingItem(null);
    setForm(null);
  }

  function closeForm() {
    setEditingItem(null);
    setForm(null);
  }

  const chartPageSize = 4;
  const chartPageCount = Math.max(1, Math.ceil(chartItems.length / chartPageSize));
  const visibleChartItems = chartItems.slice(chartPage * chartPageSize, (chartPage + 1) * chartPageSize);
  const chartWidth = 800;
  const chartHeight = 160;
  const baseline = 128;
  const groupWidth = (chartWidth - 44) / Math.max(visibleChartItems.length, 1);
  const totalMenuCalories = menuItems.reduce((sum, item) => sum + item.calories, 0);

  return (
    <main className="kitchen-dashboard kitchen-management nutrition-page">
      <KitchenSidebar active="nutrition" />
      <div className="kitchen-main kitchen-management-main nutrition-main">
        <header className="stock-hero nutrition-hero">
          <nav className="stock-breadcrumb" aria-label="Breadcrumb">
            <Link href="/dapur">Dashboard</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span aria-current="page">Data Gizi &amp; Alergen</span>
          </nav>
          <div className="stock-hero-profile">
            <span className="stock-hero-avatar"><UserRound size={17} /></span>
            <span className="stock-hero-profile-copy"><strong>Chef Budi</strong><small>Dapur</small></span>
            <ChevronDown size={14} className="stock-hero-chevron" aria-hidden="true" />
          </div>
          <Image
            className="stock-hero-cat nutrition-hero-cat"
            src="/images/nutrition-chef-cat-garden.png"
            alt=""
            width={1134}
            height={768}
            priority
          />
          <div className="stock-hero-title">
            <h1>Data Gizi &amp; Alergen</h1>
            <p>Informasi nutrisi dan potensi alergen pada menu makanan FitBite.</p>
          </div>
          <div className="nutrition-hero-note">Makanan sehat,<br />untuk tumbuh lebih baik! ♡</div>
        </header>

        <section className="nutrition-metrics" aria-label="Ringkasan nutrisi menu">
          <article>
            <span className="nutrition-metric-icon menu"><Utensils size={31} /></span>
            <div><small>Total Menu</small><strong>{menuItems.length}</strong><span>Menu tersedia</span></div>
          </article>
          <article>
            <span className="nutrition-metric-icon calories"><Flame size={32} /></span>
            <div><small>Rata-rata Kalori</small><strong>{Math.round(average("calories"))} <em>kkal</em></strong><span>per porsi</span></div>
          </article>
          <article>
            <span className="nutrition-metric-icon protein"><Dumbbell size={32} /></span>
            <div><small>Rata-rata Protein</small><strong>{Math.round(average("protein"))} <em>gram</em></strong><span>per porsi</span></div>
          </article>
          <article>
            <span className="nutrition-metric-icon fat"><Leaf size={32} /></span>
            <div><small>Rata-rata Lemak</small><strong>{Math.round(average("fat"))} <em>gram</em></strong><span>per porsi</span></div>
          </article>
        </section>

        <div className="nutrition-content-grid">
          <section className="nutrition-card nutrition-chart-card" aria-labelledby="nutrition-chart-title">
            <div className="nutrition-card-heading">
              <h2 id="nutrition-chart-title"><ChartNoAxesColumnIncreasing size={23} /> Kandungan Gizi per Menu</h2>
              <label className="nutrition-chart-filter">
                <span className="kitchen-visually-hidden">Pilih menu grafik</span>
                <select value={chartFilter} onChange={(event) => {
                  setChartFilter(event.target.value);
                  setChartPage(0);
                }} aria-label="Pilih menu untuk grafik">
                  <option value="all">Semua Menu</option>
                  <option value="Makanan">Makanan</option>
                  <option value="Buah">Buah</option>
                  <option value="Minuman">Minuman</option>
                  {menuItems.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
            <div className="nutrition-chart-legend">
              {["Kalori", "Protein", "Karbohidrat", "Lemak"].map((label, index) => (
                <span key={label}><i style={{ backgroundColor: chartColors[index] }} />{label}</span>
              ))}
            </div>
            <div className="nutrition-chart-scroll">
              {visibleChartItems.length > 0 ? (
                <svg
                  className="nutrition-chart"
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  role="img"
                  aria-label="Grafik kandungan kalori, protein, karbohidrat, dan lemak setiap menu"
                >
                  {[0, 100, 200, 300, 400].map((value) => {
                    const y = baseline - (value / 450) * 98;
                    return (
                      <g key={value}>
                        <line x1="33" x2={chartWidth - 8} y1={y} y2={y} className="nutrition-grid-line" />
                        <text x="25" y={y + 4} textAnchor="end" className="nutrition-axis-label">{value}</text>
                      </g>
                    );
                  })}
                  {visibleChartItems.map((item, index) => {
                    const values = [item.calories, item.protein, item.carbs, item.fat];
                    const groupStart = 39 + index * groupWidth;
                    const barWidth = Math.min(20, groupWidth / 6);
                    const barGap = Math.min(4, groupWidth / 30);
                    const totalBarsWidth = barWidth * 4 + barGap * 3;
                    return (
                      <g key={item.id}>
                        {values.map((value, valueIndex) => {
                          const height = Math.max(2, (value / nutrientMax[nutrientKeys[valueIndex]]) * 95);
                          const x = groupStart + (groupWidth - totalBarsWidth) / 2 + valueIndex * (barWidth + barGap);
                          const y = baseline - height;
                          return (
                            <g key={nutrientKeys[valueIndex]}>
                              <rect x={x} y={y} width={barWidth} height={height} rx="4" fill={chartColors[valueIndex]} />
                              <text x={x + barWidth / 2} y={y - 4} textAnchor="middle" className="nutrition-bar-value">{value}</text>
                            </g>
                          );
                        })}
                        <text x={groupStart + groupWidth / 2} y="151" textAnchor="middle" className="nutrition-menu-label">
                          {getMenuShortName(item.name)}
                        </text>
                        <title>{item.name}</title>
                      </g>
                    );
                  })}
                </svg>
              ) : (
                <p className="nutrition-no-chart">Tidak ada menu untuk pilihan ini.</p>
              )}
            </div>
            {chartItems.length > chartPageSize && (
              <div className="nutrition-chart-pagination">
                <span>
                  {chartPage * chartPageSize + 1}–{Math.min((chartPage + 1) * chartPageSize, chartItems.length)} dari {chartItems.length} menu
                </span>
                <div>
                  <button type="button" onClick={() => setChartPage((page) => Math.max(0, page - 1))} disabled={chartPage === 0} aria-label="Menu grafik sebelumnya">
                    <ChevronLeft size={14} />
                  </button>
                  <button type="button" onClick={() => setChartPage((page) => Math.min(chartPageCount - 1, page + 1))} disabled={chartPage >= chartPageCount - 1} aria-label="Menu grafik berikutnya">
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="nutrition-card nutrition-allergen-card" aria-labelledby="nutrition-allergen-title">
            <div className="nutrition-card-heading">
              <h2 id="nutrition-allergen-title"><ShieldCheck size={23} /> Informasi Alergen</h2>
              <button type="button" className="nutrition-text-button" onClick={() => setShowAllergenDetails((show) => !show)}>
                {showAllergenDetails ? "Tutup Detail" : "Lihat Detail"} <ChevronRight size={15} />
              </button>
            </div>
            <div className="nutrition-allergen-list">
              {allergenTypes.map((allergen) => {
                const count = menuItems.filter((item) => hasAllergen(item, allergen)).length;
                const isSelected = selectedAllergen === allergen.id;
                return (
                  <button
                    type="button"
                    className={`nutrition-allergen-item${isSelected ? " active" : ""}`}
                    key={allergen.id}
                    onClick={() => {
                      setSelectedAllergen(isSelected ? null : allergen.id);
                      setSelectedMenuId("");
                    }}
                    aria-pressed={isSelected}
                    aria-label={`${allergen.label}, ${count} menu`}
                  >
                    <span>{allergen.icon}</span>
                    <strong>{allergen.label}</strong>
                  </button>
                );
              })}
            </div>
            <div className="nutrition-allergen-notice">
              <AlertCircle size={25} />
              <p>Menu dapat mengandung alergen di atas.<br />Pastikan untuk memeriksa sebelum konsumsi.</p>
            </div>
            {showAllergenDetails && (
              <div className="nutrition-allergen-details">
                {allergenTypes.map((allergen) => {
                  const affectedMenus = menuItems.filter((item) => hasAllergen(item, allergen));
                  return (
                    <p key={allergen.id}>
                      <strong>{allergen.label} ({affectedMenus.length} menu):</strong>{" "}
                      {affectedMenus.length > 0 ? affectedMenus.map((item) => item.name).join(", ") : "Belum digunakan pada menu."}
                    </p>
                  );
                })}
              </div>
            )}
          </section>

          <section className="nutrition-card nutrition-detail-card" aria-labelledby="nutrition-detail-title">
            <div className="nutrition-card-heading">
              <h2 id="nutrition-detail-title"><ShieldCheck size={22} /> Detail Nutrisi Menu <Info size={15} /></h2>
              {selectedMenu && (
                <button type="button" className="nutrition-edit-button" onClick={() => openEditForm(selectedMenu)}>
                  <Pencil size={14} /> Ubah Data
                </button>
              )}
            </div>
            {selectedMenu ? (
              <>
                <div className="nutrition-detail-content">
                  <div className="nutrition-detail-image">
                    <Image src={selectedMenu.image} alt={selectedMenu.name} fill sizes="(max-width: 760px) 140px, 190px" />
                  </div>
                  <div className="nutrition-detail-info">
                    <div className="nutrition-detail-title-row">
                      <h3>{selectedMenu.name}</h3>
                      <span className={`nutrition-availability${(selectedMenu.available ?? true) && selectedMenu.stock > 0 ? " active" : ""}`}>
                        {(selectedMenu.available ?? true) && selectedMenu.stock > 0 ? "Tersedia" : "Tidak tersedia"}
                      </span>
                    </div>
                    <p>{selectedMenu.description}</p>
                    <div className="nutrition-values">
                      <span><Flame size={17} /><strong>{selectedMenu.calories}</strong><small>kkal</small></span>
                      <span><Dumbbell size={17} /><strong>{selectedMenu.protein} gram</strong><small>Protein</small></span>
                      <span><Leaf size={17} /><strong>{selectedMenu.carbs} gram</strong><small>Karbohidrat</small></span>
                      <span><span className="nutrition-droplet">●</span><strong>{selectedMenu.fat} gram</strong><small>Lemak</small></span>
                    </div>
                  </div>
                </div>
                <div className="nutrition-detail-allergens">
                  <strong>Alergen</strong>
                  {selectedMenu.allergens.length > 0
                    ? selectedMenu.allergens.map((allergen) => <span key={allergen}>{allergen}</span>)
                    : <span className="nutrition-safe-tag">Tidak ada alergen tercatat</span>}
                </div>
                <label className="nutrition-menu-selector">
                  <span>Pilih menu untuk melihat detail</span>
                  <select value={selectedMenu.id} onChange={(event) => setSelectedMenuId(event.target.value)} aria-label="Pilih menu untuk detail nutrisi">
                    {filteredMenuItems.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </>
            ) : (
              <p className="nutrition-no-detail">Tidak ada menu dengan alergen tersebut.</p>
            )}
          </section>

          <section className="nutrition-card nutrition-tips-card" aria-labelledby="nutrition-tips-title">
            <div className="nutrition-card-heading">
              <h2 id="nutrition-tips-title"><Lightbulb size={22} /> Tips Gizi Sehat</h2>
              <button type="button" className="nutrition-text-button" onClick={() => setShowAllTips((show) => !show)}>
                {showAllTips ? "Ringkas" : "Lihat Semua"} <ChevronRight size={15} />
              </button>
            </div>
            <div className="nutrition-tips-content">
              <div className="nutrition-tips-cat">
                <Image src="/images/nutrition-chef-cat-garden.png" alt="" fill sizes="(max-width: 760px) 120px, 180px" />
              </div>
              <ul>
                {nutritionTips.slice(0, showAllTips ? nutritionTips.length : 3).map((tip) => (
                  <li key={tip}><Check size={15} />{tip}</li>
                ))}
                {showAllTips && (
                  <>
                    <li><Check size={15} />Perbarui informasi nutrisi setiap kali resep berubah.</li>
                    <li><Check size={15} />Cantumkan alergen dengan jelas pada setiap menu.</li>
                  </>
                )}
              </ul>
            </div>
          </section>
        </div>

        <p className="nutrition-data-note">
          Menampilkan {filteredMenuItems.length} dari {menuItems.length} menu
          {selectedAllergen && ` dengan alergen ${allergenTypes.find((allergen) => allergen.id === selectedAllergen)?.label}`}
          {" · "}Total kalori menu: {totalMenuCalories.toLocaleString("id-ID")} kkal
          {selectedAllergen && <button type="button" onClick={() => setSelectedAllergen(null)}>Hapus filter</button>}
        </p>
      </div>

      {editingItem && form && (
        <div className="kitchen-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section className="kitchen-modal kitchen-nutrition-modal" role="dialog" aria-modal="true" aria-labelledby="nutrition-form-title">
            <div className="kitchen-modal-heading">
              <div>
                <span>DATA MENU</span>
                <h2 id="nutrition-form-title">Ubah Gizi &amp; Alergen</h2>
                <p>{editingItem.name}</p>
              </div>
              <button type="button" className="kitchen-modal-close" onClick={closeForm} aria-label="Tutup form">
                <X size={19} />
              </button>
            </div>
            <form className="kitchen-menu-form" onSubmit={saveNutrition}>
              <label>Kalori (kkal)
                <input required type="number" min="0" step="1" value={form.calories} onChange={(event) => setForm({ ...form, calories: event.target.value })} />
              </label>
              <label>Protein (gram)
                <input required type="number" min="0" step="0.1" value={form.protein} onChange={(event) => setForm({ ...form, protein: event.target.value })} />
              </label>
              <label>Lemak (gram)
                <input required type="number" min="0" step="0.1" value={form.fat} onChange={(event) => setForm({ ...form, fat: event.target.value })} />
              </label>
              <label>Karbohidrat (gram)
                <input required type="number" min="0" step="0.1" value={form.carbs} onChange={(event) => setForm({ ...form, carbs: event.target.value })} />
              </label>
              <label className="kitchen-form-wide">Alergen
                <input value={form.allergens} placeholder="Contoh: susu, kacang" onChange={(event) => setForm({ ...form, allergens: event.target.value })} />
                <small>Pisahkan beberapa alergen dengan koma. Kosongkan jika tidak ada.</small>
              </label>
              <div className="kitchen-form-actions">
                <button type="button" className="kitchen-cancel-button" onClick={closeForm}>Batal</button>
                <button type="submit" className="kitchen-primary-button"><Check size={16} /> Simpan Perubahan</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
