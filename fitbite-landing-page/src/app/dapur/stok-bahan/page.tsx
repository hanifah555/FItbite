"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CircleCheck,
  CircleX,
  Leaf,
  Pencil,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import KitchenSidebar from "../_components/KitchenSidebar";
import {
  getKitchenInventoryStatus,
  inventoryCategories,
  type KitchenInventoryCategory,
  type KitchenInventoryItem,
  type KitchenInventoryStatus,
} from "../_components/inventory-data";
import { useKitchenInventory } from "../_components/useKitchenInventory";
import "../dapur.scss";

type InventoryForm = {
  name: string;
  category: KitchenInventoryCategory;
  quantity: string;
  unit: string;
  minQuantity: string;
  emoji: string;
};

const emptyForm: InventoryForm = {
  name: "",
  category: "Sayuran",
  quantity: "",
  unit: "Kg",
  minQuantity: "5",
  emoji: "🥬",
};

const pageSize = 6;

export default function StokBahanPage() {
  const [inventory, setInventory] = useKitchenInventory();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Semua kategori");
  const [statusFilter, setStatusFilter] = useState<"Semua status" | KitchenInventoryStatus>("Semua status");
  const [currentPage, setCurrentPage] = useState(1);
  const [editingItem, setEditingItem] = useState<KitchenInventoryItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState<InventoryForm>(emptyForm);

  const summary = useMemo(() => inventory.reduce(
    (counts, item) => {
      counts[getKitchenInventoryStatus(item)] += 1;
      return counts;
    },
    { Aman: 0, Menipis: 0, Habis: 0 },
  ), [inventory]);

  const filteredInventory = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase("id");
    return inventory.filter((item) => {
      const matchesQuery = !searchTerm
        || item.name.toLocaleLowerCase("id").includes(searchTerm)
        || item.category.toLocaleLowerCase("id").includes(searchTerm);
      const matchesCategory = categoryFilter === "Semua kategori" || item.category === categoryFilter;
      const matchesStatus = statusFilter === "Semua status" || getKitchenInventoryStatus(item) === statusFilter;
      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [categoryFilter, inventory, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInventory.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const visibleInventory = filteredInventory.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);
  const percentage = (count: number) => inventory.length === 0 ? 0 : Math.round((count / inventory.length) * 100);

  function openAddForm() {
    setEditingItem(null);
    setForm({ ...emptyForm });
    setIsFormOpen(true);
  }

  function openEditForm(item: KitchenInventoryItem) {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      quantity: String(item.quantity),
      unit: item.unit,
      minQuantity: String(item.minQuantity),
      emoji: item.emoji,
    });
    setIsFormOpen(true);
  }

  function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updatedItem: KitchenInventoryItem = {
      id: editingItem?.id ?? `stock-${Date.now()}`,
      name: form.name.trim(),
      category: form.category,
      quantity: Number(form.quantity),
      unit: form.unit.trim(),
      minQuantity: Number(form.minQuantity),
      emoji: form.emoji.trim() || "📦",
    };

    setInventory((items) => editingItem
      ? items.map((item) => item.id === editingItem.id ? updatedItem : item)
      : [updatedItem, ...items]);
    setCurrentPage(1);
    setIsFormOpen(false);
  }

  function deleteItem(item: KitchenInventoryItem) {
    if (!window.confirm(`Hapus bahan "${item.name}" dari daftar stok?`)) return;
    setInventory((items) => items.filter((currentItem) => currentItem.id !== item.id));
    setCurrentPage(1);
  }

  function updateQuery(value: string) {
    setQuery(value);
    setCurrentPage(1);
  }

  function updateCategory(value: string) {
    setCategoryFilter(value);
    setCurrentPage(1);
  }

  function updateStatus(value: string) {
    if (value !== "Semua status" && value !== "Aman" && value !== "Menipis" && value !== "Habis") return;
    setStatusFilter(value);
    setCurrentPage(1);
  }

  function updateFormCategory(value: string) {
    const category = inventoryCategories.find((itemCategory) => itemCategory === value);
    if (category) setForm((currentForm) => ({ ...currentForm, category }));
  }

  return (
    <main className="kitchen-dashboard kitchen-management stock-page">
      <KitchenSidebar active="stock" />
      <div className="kitchen-main kitchen-management-main">
        <header className="stock-hero">
          <nav className="stock-breadcrumb" aria-label="Breadcrumb">
            <Link href="/dapur">Dashboard</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span aria-current="page">Stok Bahan Dapur</span>
          </nav>
          <div className="stock-hero-profile">
            <span className="stock-hero-avatar"><UserRound size={17} /></span>
            <span className="stock-hero-profile-copy"><strong>Chef Budi</strong><small>Admin Dapur</small></span>
            <ChevronDown size={14} className="stock-hero-chevron" aria-hidden="true" />
          </div>
          <Image
            className="stock-hero-cat"
            src="/images/fibi-chef-cat.png"
            alt=""
            width={1130}
            height={768}
            priority
          />
          <div className="stock-hero-title">
            <h1>Stok Bahan Dapur <Leaf size={19} aria-hidden="true" /></h1>
            <p>Pantau dan kelola stok bahan dapur Anda dengan mudah.</p>
          </div>
        </header>

        <section className="stock-summary" aria-label="Ringkasan stok bahan">
          <article className="stock-summary-card stock-summary-total">
            <span className="stock-summary-icon"><span aria-hidden="true">📦</span></span>
            <span className="stock-summary-copy"><small>Total Bahan</small><strong>{inventory.length}</strong><span>Jenis bahan terdaftar</span></span>
          </article>
          <article className="stock-summary-card stock-summary-safe">
            <span className="stock-summary-icon"><CircleCheck size={21} /></span>
            <span className="stock-summary-copy"><small>Stok Aman</small><strong>{summary.Aman}</strong><span>Persediaan mencukupi</span></span>
            <span className="stock-summary-percentage stock-percentage-safe">{percentage(summary.Aman)}%</span>
          </article>
          <article className="stock-summary-card stock-summary-low">
            <span className="stock-summary-icon"><TriangleAlert size={21} /></span>
            <span className="stock-summary-copy"><small>Stok Menipis</small><strong>{summary.Menipis}</strong><span>Perlu segera ditambah</span></span>
            <span className="stock-summary-percentage stock-percentage-low">{percentage(summary.Menipis)}%</span>
          </article>
          <article className="stock-summary-card stock-summary-empty">
            <span className="stock-summary-icon"><CircleX size={21} /></span>
            <span className="stock-summary-copy"><small>Stok Habis</small><strong>{summary.Habis}</strong><span>Bahan perlu diisi ulang</span></span>
            <span className="stock-summary-percentage stock-percentage-empty">{percentage(summary.Habis)}%</span>
          </article>
        </section>

        <section className="stock-list-section" aria-label="Daftar stok bahan">
          <div className="stock-list-heading">
            <div>
              <h2>Daftar Bahan</h2>
              <p>Kelola jumlah persediaan bahan dapur.</p>
            </div>
            <button type="button" className="kitchen-primary-button" onClick={openAddForm}>
              <Plus size={17} /> Tambah Stok
            </button>
          </div>

          <div className="stock-toolbar">
            <label className="kitchen-search stock-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Cari nama bahan..."
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
                aria-label="Cari nama bahan"
              />
            </label>
            <label className="stock-filter-label">
              <span className="kitchen-visually-hidden">Filter kategori</span>
              <select value={categoryFilter} onChange={(event) => updateCategory(event.target.value)}>
                <option>Semua kategori</option>
                {inventoryCategories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label className="stock-filter-label">
              <span className="kitchen-visually-hidden">Filter status</span>
              <select value={statusFilter} onChange={(event) => updateStatus(event.target.value)}>
                <option>Semua status</option>
                <option>Aman</option>
                <option>Menipis</option>
                <option>Habis</option>
              </select>
            </label>
          </div>

          <div className="stock-table-wrap">
            <table className="stock-table">
              <thead>
                <tr>
                  <th scope="col">Nama Bahan</th>
                  <th scope="col">Kategori</th>
                  <th scope="col">Jumlah Stok</th>
                  <th scope="col">Batas Minimum</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="kitchen-visually-hidden">Aksi</span></th>
                </tr>
              </thead>
              <tbody>
                {visibleInventory.map((item) => {
                  const status = getKitchenInventoryStatus(item);
                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="stock-item-name">
                          <span className="stock-item-emoji" aria-hidden="true">{item.emoji}</span>
                          <strong>{item.name}</strong>
                        </span>
                      </td>
                      <td><span className="stock-category-tag">{item.category}</span></td>
                      <td><strong className="stock-quantity">{item.quantity}</strong> <span className="stock-unit">{item.unit}</span></td>
                      <td>{item.minQuantity} <span className="stock-unit">{item.unit}</span></td>
                      <td><span className={`stock-status stock-status-${status.toLocaleLowerCase("id")}`}>{status}</span></td>
                      <td>
                        <div className="stock-actions">
                          <button type="button" className="stock-action-edit" onClick={() => openEditForm(item)} aria-label={`Edit ${item.name}`} title="Edit stok">
                            <Pencil size={15} />
                          </button>
                          <button type="button" className="stock-action-delete" onClick={() => deleteItem(item)} aria-label={`Hapus ${item.name}`} title="Hapus bahan">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visibleInventory.length === 0 && (
                  <tr><td className="stock-empty-cell" colSpan={6}>Bahan tidak ditemukan. Coba ubah pencarian atau filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="stock-pagination">
            <span>Menampilkan {filteredInventory.length === 0 ? 0 : (visiblePage - 1) * pageSize + 1}–{Math.min(visiblePage * pageSize, filteredInventory.length)} dari {filteredInventory.length} bahan</span>
            <div>
              <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={visiblePage === 1} aria-label="Halaman sebelumnya">
                <ChevronLeft size={17} />
              </button>
              <span>Halaman {visiblePage} dari {totalPages}</span>
              <button type="button" onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} disabled={visiblePage === totalPages} aria-label="Halaman berikutnya">
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {isFormOpen && (
        <div className="kitchen-modal-backdrop">
          <section className="kitchen-modal" role="dialog" aria-modal="true" aria-labelledby="stock-form-title">
            <div className="kitchen-modal-heading">
              <div>
                <span>PERSEDIAAN DAPUR</span>
                <h2 id="stock-form-title">{editingItem ? "Edit Stok Bahan" : "Tambah Stok Bahan"}</h2>
                <p>Isi informasi bahan dan batas minimum stok.</p>
              </div>
              <button type="button" className="kitchen-modal-close" onClick={() => setIsFormOpen(false)} aria-label="Tutup form">
                <X size={19} />
              </button>
            </div>
            <form className="kitchen-menu-form" onSubmit={saveItem}>
              <label className="kitchen-form-wide">Nama Bahan
                <input required maxLength={60} placeholder="Contoh: Brokoli" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </label>
              <label>Kategori
                <select value={form.category} onChange={(event) => updateFormCategory(event.target.value)}>
                  {inventoryCategories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label>Ikon
                <input maxLength={8} value={form.emoji} onChange={(event) => setForm({ ...form, emoji: event.target.value })} aria-label="Ikon bahan" />
              </label>
              <label>Jumlah Stok
                <input required type="number" min="0" step="0.1" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
              </label>
              <label>Satuan
                <input required maxLength={16} placeholder="Kg, Liter, Butir" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} />
              </label>
              <label className="kitchen-form-wide">Batas Minimum
                <input required type="number" min="0" step="0.1" value={form.minQuantity} onChange={(event) => setForm({ ...form, minQuantity: event.target.value })} />
                <small>Stok akan ditandai menipis jika jumlahnya sama dengan atau di bawah batas ini.</small>
              </label>
              <div className="kitchen-form-actions">
                <button type="button" className="kitchen-cancel-button" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="kitchen-primary-button"><Check size={16} /> Simpan Stok</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
