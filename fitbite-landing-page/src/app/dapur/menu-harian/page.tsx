"use client";

import Image from "next/image";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import KitchenSidebar from "../_components/KitchenSidebar";
import { formatKitchenPrice, type KitchenMenuItem } from "../_components/menu-data";
import { useKitchenMenus } from "../_components/useKitchenMenus";
import "../dapur.scss";

type MenuForm = {
  name: string;
  category: KitchenMenuItem["category"];
  description: string;
  image: string;
  price: string;
  stock: string;
  calories: string;
  protein: string;
  fat: string;
  carbs: string;
  allergens: string;
  available: boolean;
  showToday: boolean;
};

const emptyForm: MenuForm = {
  name: "",
  category: "Makanan",
  description: "",
  image: "/images/menu-ayam-panggang.jpg",
  price: "",
  stock: "20",
  calories: "",
  protein: "",
  fat: "",
  carbs: "",
  allergens: "",
  available: true,
  showToday: true,
};

const menuImages = [
  { src: "/images/menu-buah.jpg", label: "Buah potong" },
  { src: "/images/menu-yougurt.jpg", label: "Yogurt" },
  { src: "/images/menu-tempe.jpg", label: "Tempe tahu" },
  { src: "/images/menu-ayam-panggang.jpg", label: "Ayam panggang" },
  { src: "/images/menu-ayam-kari.jpg", label: "Ayam kari" },
  { src: "/images/menu-oatmeal.jpg", label: "Oatmeal" },
  { src: "/images/menu-salad.jpg", label: "Salad" },
  { src: "/images/menu-salmon.jpg", label: "Salmon" },
  { src: "/images/menu-jus.jpg", label: "Jus jeruk" },
  { src: "/images/menu-smoothie.jpg", label: "Smoothie" },
  { src: "/images/menu-teh.jpg", label: "Teh" },
];

export default function MenuHarianPage() {
  const [menuItems, setMenuItems] = useKitchenMenus();
  const [query, setQuery] = useState("");
  const [editingItem, setEditingItem] = useState<KitchenMenuItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState<MenuForm>(emptyForm);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    setTodayLabel(new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date()));
  }, []);

  const filteredItems = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase("id");
    if (!searchTerm) return menuItems;

    return menuItems.filter((item) =>
      [item.name, item.category, item.description, item.allergens.join(" ")].some((value) =>
        value.toLocaleLowerCase("id").includes(searchTerm),
      ),
    );
  }, [menuItems, query]);

  function openAddForm() {
    setEditingItem(null);
    setForm({ ...emptyForm });
    setIsFormOpen(true);
  }

  function openEditForm(item: KitchenMenuItem) {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      description: item.description,
      image: item.image,
      price: String(item.price),
      stock: String(item.stock),
      calories: String(item.calories),
      protein: String(item.protein),
      fat: String(item.fat),
      carbs: String(item.carbs),
      allergens: item.allergens.join(", "),
      available: item.available ?? true,
      showToday: item.showToday ?? true,
    });
    setIsFormOpen(true);
  }

  function saveMenu(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextItem: KitchenMenuItem = {
      id: editingItem?.id ?? `menu-${Date.now()}`,
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      image: form.image,
      price: Number(form.price),
      stock: Number(form.stock),
      calories: Number(form.calories),
      protein: Number(form.protein),
      fat: Number(form.fat),
      carbs: Number(form.carbs),
      allergens: form.allergens.split(",").map((allergen) => allergen.trim()).filter(Boolean),
      available: form.available,
      showToday: form.showToday,
    };

    setMenuItems((currentItems) =>
      editingItem
        ? currentItems.map((item) => item.id === editingItem.id ? nextItem : item)
        : [nextItem, ...currentItems],
    );
    setIsFormOpen(false);
  }

  function deleteMenu(item: KitchenMenuItem) {
    if (!window.confirm(`Hapus menu "${item.name}"?`)) return;
    setMenuItems((currentItems) => currentItems.filter((currentItem) => currentItem.id !== item.id));
  }

  return (
    <main className="kitchen-dashboard kitchen-management kitchen-menu-page">
      <KitchenSidebar active="menu" />
      <div className="kitchen-main kitchen-management-main">
        <header className="kitchen-header kitchen-management-header">
          <div>
            <nav className="kitchen-breadcrumb" aria-label="Breadcrumb">
              <span>Dashboard</span><span aria-hidden="true">›</span><strong>Menu Harian</strong>
            </nav>
            <h1>Menu Harian</h1>
            <p className="kitchen-header-copy">Kelola menu makanan harian untuk pelanggan FitBite.</p>
          </div>
          <div className="kitchen-location">
            <span className="kitchen-location-avatar">D</span>
            <span><strong>Dapur FitBite Pusat</strong><small>Portal Dapur</small></span>
          </div>
        </header>

        <section className="kitchen-menu-hero" aria-label="Menu hari ini">
          <div className="kitchen-menu-hero-date">
            <CalendarDays size={43} strokeWidth={2.2} />
            <div>
              <h2>Menu Hari Ini</h2>
              <p>{todayLabel || "Menu aktif untuk hari ini"}</p>
            </div>
          </div>
          <p className="kitchen-menu-hero-quote">“Makanan bergizi,<br />untuk kucing yang sehat!”</p>
          <div className="kitchen-menu-hero-cat">
            <Image src="/images/menu-daily-chef-cat.png" alt="" fill sizes="(max-width: 760px) 140px, 260px" />
          </div>
        </section>

        <div className="kitchen-management-toolbar">
          <button type="button" className="kitchen-primary-button" onClick={openAddForm}>
            <Plus size={17} /> Tambah Menu
          </button>
          <label className="kitchen-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Cari menu..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Cari menu"
            />
          </label>
        </div>

        <section className="kitchen-management-card" aria-label="Daftar menu harian">
          {filteredItems.length > 0 ? (
            <div className="kitchen-menu-table-scroll">
              <table className="kitchen-menu-table">
                <thead>
                  <tr>
                    <th scope="col">Menu</th>
                    <th scope="col">Deskripsi</th>
                    <th scope="col">Jumlah Porsi</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => {
                    const isAvailable = (item.available ?? true) && item.stock > 0;
                    const statusLabel = item.stock === 0 ? "Habis" : isAvailable ? "Tersedia" : "Tidak tersedia";

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="kitchen-table-menu">
                            <div className="kitchen-management-photo">
                              <Image src={item.image} alt="" fill sizes="64px" />
                            </div>
                            <div>
                              <strong>{item.name}</strong>
                              <span>{item.category} · {formatKitchenPrice(item.price)}</span>
                            </div>
                          </div>
                        </td>
                        <td className="kitchen-table-description">{item.description}</td>
                        <td className="kitchen-table-portions">{item.stock} porsi</td>
                        <td>
                          <span className={`kitchen-menu-status${isAvailable ? " is-available" : " is-unavailable"}`}>
                            <span aria-hidden="true" />{statusLabel}
                          </span>
                        </td>
                        <td>
                          <div className="kitchen-menu-row-actions">
                            <button type="button" className="kitchen-soft-button" onClick={() => openEditForm(item)}>
                              <Pencil size={14} /> Edit
                            </button>
                            <button type="button" className="kitchen-danger-button" onClick={() => deleteMenu(item)}>
                              <Trash2 size={14} /> Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="kitchen-empty-state">Menu tidak ditemukan. Coba kata kunci lain.</p>
          )}
        </section>
        <p className="kitchen-menu-count">
          Menampilkan {filteredItems.length} dari {menuItems.length} menu
        </p>
      </div>

      {isFormOpen && (
        <div className="kitchen-modal-backdrop">
          <section className="kitchen-modal" role="dialog" aria-modal="true" aria-labelledby="menu-form-title">
            <div className="kitchen-modal-heading">
              <div>
                <span>PORTAL DAPUR</span>
                <h2 id="menu-form-title">{editingItem ? "Edit Menu" : "Tambah Menu Baru"}</h2>
              </div>
              <button type="button" className="kitchen-modal-close" onClick={() => setIsFormOpen(false)} aria-label="Tutup form">
                <X size={19} />
              </button>
            </div>
            <form className="kitchen-menu-form" onSubmit={saveMenu}>
              <label className="kitchen-form-wide">Nama Menu
                <input required maxLength={70} placeholder="cth. Nasi Ayam Panggang" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </label>
              <label>Kategori
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as KitchenMenuItem["category"] })}>
                  <option value="Makanan">Makanan</option>
                  <option value="Buah">Buah</option>
                  <option value="Minuman">Minuman</option>
                </select>
              </label>
              <label>Harga (Rp)
                <input required type="number" min="0" step="500" placeholder="18000" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} />
              </label>
              <label className="kitchen-form-wide">Deskripsi
                <textarea required rows={3} maxLength={180} placeholder="Deskripsi singkat menu..." value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
              </label>
              <label className="kitchen-form-wide">Foto Menu
                <select value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })}>
                  {menuImages.map((image) => <option value={image.src} key={image.src}>{image.label}</option>)}
                </select>
              </label>
              <div className="kitchen-menu-image-preview">
                <Image src={form.image} alt={`Pratinjau ${menuImages.find((image) => image.src === form.image)?.label ?? "menu"}`} fill sizes="124px" />
              </div>
              <label>Kalori (kkal)
                <input required type="number" min="0" step="1" placeholder="425" value={form.calories} onChange={(event) => setForm({ ...form, calories: event.target.value })} />
              </label>
              <label>Stok Porsi
                <input required type="number" min="0" step="1" placeholder="20" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} />
              </label>
              <label>Protein (gram)
                <input required type="number" min="0" step="0.1" placeholder="42" value={form.protein} onChange={(event) => setForm({ ...form, protein: event.target.value })} />
              </label>
              <label>Lemak (gram)
                <input required type="number" min="0" step="0.1" placeholder="12" value={form.fat} onChange={(event) => setForm({ ...form, fat: event.target.value })} />
              </label>
              <label>Karbohidrat (gram)
                <input required type="number" min="0" step="0.1" placeholder="45" value={form.carbs} onChange={(event) => setForm({ ...form, carbs: event.target.value })} />
              </label>
              <label>Alergen <span className="kitchen-form-hint">(pisah koma)</span>
                <input value={form.allergens} placeholder="cth. kedelai, telur" onChange={(event) => setForm({ ...form, allergens: event.target.value })} />
              </label>
              <label className="kitchen-form-checkbox">
                <input type="checkbox" checked={form.available} onChange={(event) => setForm({ ...form, available: event.target.checked })} />
                <span>Tersedia untuk dipesan</span>
              </label>
              <label className="kitchen-form-checkbox">
                <input type="checkbox" checked={form.showToday} onChange={(event) => setForm({ ...form, showToday: event.target.checked })} />
                <span>Tampilkan di menu hari ini</span>
              </label>
              <div className="kitchen-form-actions">
                <button type="button" className="kitchen-cancel-button" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="kitchen-primary-button">
                  <Check size={16} /> {editingItem ? "Simpan Perubahan" : "Tambah Menu"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
