"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  Boxes,
  House,
  Leaf,
  LogOut,
  CirclePlus,
  Truck,
  Utensils,
} from "lucide-react";
import { queueAuthToast } from "@/lib/auth-toast";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";

type KitchenSection = "home" | "menu" | "nutrition" | "stock" | "orders" | "requests" | "status" | "evaluation";

const navigation = [
  { label: "Beranda", icon: House, href: "/dapur", section: "home" as const },
  { label: "Menu Harian", icon: Utensils, href: "/dapur/menu-harian", section: "menu" as const },
  { label: "Gizi & Alergen", icon: Leaf, href: "/dapur/gizi-alergen", section: "nutrition" as const },
  { label: "Stok Bahan", icon: Boxes, href: "/dapur/stok-bahan", section: "stock" as const },
  { label: "Pesanan Masuk", icon: ClipboardList, href: "/dapur/pesanan-masuk", section: "orders" as const },
  { label: "Request Tambahan", icon: CirclePlus, href: "/dapur/request-tambahan", section: "requests" as const },
  { label: "Status Pesanan", icon: Truck, href: "/dapur/status-pesanan", section: "status" as const },
  { label: "Evaluasi Harian", icon: ChartNoAxesColumnIncreasing, href: "/dapur/evaluasi-harian", section: "evaluation" as const },
];

export default function KitchenSidebar({ active }: { active: KitchenSection }) {
  const router = useRouter();

  async function logOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      reportBackendError("Gagal keluar dari akun", error);
      return;
    }
    queueAuthToast({ message: "Kamu sudah keluar. Sampai jumpa!", tone: "info" });
    router.push("/");
  }

  return (
    <aside className="kitchen-sidebar">
      <Link className="kitchen-brand" href="/" aria-label="FitBite, halaman utama">
        <Image src="/images/fitbite-green-leaf-logo-new.png" alt="FitBite" width={2048} height={768} priority />
      </Link>
      <p className="kitchen-sidebar-label">PORTAL DAPUR</p>
      <nav className="kitchen-nav" aria-label="Navigasi portal dapur">
        {navigation.map(({ label, icon: Icon, href, section }) => {
          const isActive = section === active;

          if (!href || !section) {
            return (
              <span className="kitchen-nav-link is-disabled" aria-disabled="true" key={label}>
                <Icon size={18} strokeWidth={2.2} />
                <span>{label}</span>
              </span>
            );
          }

          return (
            <Link
              className={`kitchen-nav-link${isActive ? " active" : ""}`}
              href={href}
              key={label}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={18} strokeWidth={2.2} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <button className="kitchen-logout" type="button" onClick={logOut}>
        <LogOut size={18} />
        <span>Keluar</span>
      </button>
    </aside>
  );
}
