import Image from "next/image";
import { Dumbbell, Flame, ShoppingCart } from "lucide-react";

const menus = [
  {
    category: "Buah",
    name: "Buah Potong Campur",
    calories: "150 kkal",
    protein: "2g protein",
    allergen: "susu, gluten",
    price: "Rp 12.000",
    image: "/images/menu-buah.jpg",
  },
  {
    category: "Buah",
    name: "Yogurt Granola Buah",
    calories: "260 kkal",
    protein: "12g protein",
    allergen: "susu, gluten",
    price: "Rp 16.000",
    image: "/images/menu-yougurt.jpg",
  },
  {
    category: "Makanan",
    name: "Bowl Tempe Tahu",
    calories: "380 kkal",
    protein: "24g protein",
    allergen: "kedelai, kacang",
    price: "Rp 15.000",
    image: "/images/menu-tempe.jpg",
  },
  {
    category: "Makanan",
    name: "Nasi Ayam Panggang",
    calories: "425 kkal",
    protein: "42g protein",
    allergen: "kedelai",
    price: "Rp 18.000",
    image: "/images/menu-ayam-panggang.jpg",
  },
  {
    category: "Makanan",
    name: "Nasi Merah Ayam Kari",
    calories: "480 kkal",
    protein: "38g protein",
    allergen: "kedelai, santan",
    price: "Rp 19.000",
    image: "/images/menu-ayam-kari.jpg",
  },
  {
    category: "Makanan",
    name: "Oatmeal Pisang Madu",
    calories: "320 kkal",
    protein: "10g protein",
    allergen: "gluten",
    price: "Rp 17.000",
    image: "/images/menu-oatmeal.jpg",
  },
  {
    category: "Makanan",
    name: "Salad Ayam Segar",
    calories: "350 kkal",
    protein: "35g protein",
    allergen: "telur",
    price: "Rp 18.000",
    image: "/images/menu-salad.jpg",
  },
  {
    category: "Makanan",
    name: "Salmon Panggang Nasi Merah",
    calories: "520 kkal",
    protein: "45g protein",
    allergen: "ikan, susu",
    price: "Rp 20.000",
    image: "/images/menu-salmon.jpg",
  },
];

export default function FavoriteMenu() {
  return (
    <section className="menu-page-section" id="menu">
      <div className="menu-page-shell">
        <div className="menu-page-content">
          <div className="menu-page-intro">
            <p className="menu-page-kicker">Makan sehat untuk hari lebih produktif</p>
          </div>

          <div className="menu-grid">
            {menus.map((menu) => (
              <article className="menu-card" key={menu.name}>
                <div className="menu-card-image">
                  <span className="menu-card-badge">{menu.category}</span>
                  <Image src={menu.image} alt={menu.name} fill sizes="(max-width: 700px) 50vw, 25vw" />
                </div>

                <div className="menu-card-body">
                  <h3>{menu.name}</h3>

                  <div className="menu-card-stats">
                    <span>
                      <Flame size={14} />
                      {menu.calories}
                    </span>
                    <span>
                      <Dumbbell size={14} />
                      {menu.protein}
                    </span>
                  </div>

                  <p className="menu-card-allergen">Alergen: {menu.allergen}</p>

                  <div className="menu-card-footer">
                    <strong>{menu.price}</strong>
                    <button type="button" className="menu-cart-button" aria-label={`Tambah ${menu.name} ke keranjang`}>
                      <ShoppingCart size={15} />
                      <span>+ Keranjang</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
