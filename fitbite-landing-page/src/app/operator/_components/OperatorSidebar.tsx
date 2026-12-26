"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Boxes,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ChevronDown,
  House,
  Leaf,
  LogOut,
  Package,
  Settings,
  Users,
} from "lucide-react";
import { queueAuthToast } from "@/lib/auth-toast";
import { reportBackendError } from "@/lib/backend-errors";
import { supabase } from "@/lib/supabase";

const navigation = [
  { label: "Dashboard", href: "/operator", icon: House, active: "dashboard" },
  { label: "Pengguna", href: "/operator/pengguna", icon: Users, active: "users" },
  { label: "Paket Langganan", href: "/operator/paket-langganan", icon: Package, active: "packages" },
  { label: "Status Langganan", href: "/operator/status-langganan", icon: CheckCircle2, active: "status" },
  { label: "Laporan", href: "/operator/laporan", icon: ChartNoAxesColumnIncreasing, active: "reports" },
  { label: "Backup & Data", href: "/operator/backup-data", icon: Boxes, active: "backup" },
  { label: "Pengaturan", href: "/operator/pengaturan", icon: Settings, active: "settings" },
];

type OperatorReportSection = "pendapatan" | "keuangan-dapur" | "perkembangan";

type OperatorSidebarProps = {
  active: "dashboard" | "users" | "packages" | "status" | "reports" | "backup" | "settings";
  activeReport?: OperatorReportSection;
  onReportSelect?: (section: OperatorReportSection) => void;
};

export default function OperatorSidebar({ active, activeReport, onReportSelect }: OperatorSidebarProps) {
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
    <aside className="operator-sidebar">
      <Link className="operator-brand" href="/" aria-label="FitBite, halaman utama">
        <Image src="/images/fitbite-green-leaf-logo-new.png" alt="FitBite" width={2048} height={768} priority />
      </Link>
      <p className="operator-sidebar-label">PORTAL OPERATOR</p>
      <nav className="operator-nav" aria-label="Navigasi operator">
        {navigation.map(({ label, href, icon: Icon, active: activeItem }) => {
          const isActive = activeItem === active;

          return (
            <div className="operator-nav-group" key={label}>
              <Link
                className={`operator-nav-link${isActive ? " active" : ""}`}
                href={href}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={18} />
                <span>{label}</span>
                {label === "Laporan" && <ChevronDown className="operator-nav-chevron" size={15} />}
              </Link>
              {label === "Laporan" && active === "reports" && (
                <div className="operator-nav-submenu">
                  <a className={activeReport === "pendapatan" ? "active" : ""} aria-current={activeReport === "pendapatan" ? "page" : undefined} href="/operator/laporan#pendapatan" onClick={() => onReportSelect?.("pendapatan")}>Laporan Pendapatan</a>
                  <a className={activeReport === "keuangan-dapur" ? "active" : ""} aria-current={activeReport === "keuangan-dapur" ? "page" : undefined} href="/operator/laporan#keuangan-dapur" onClick={() => onReportSelect?.("keuangan-dapur")}>Laporan Keuangan Dapur</a>
                  <a className={activeReport === "perkembangan" ? "active" : ""} aria-current={activeReport === "perkembangan" ? "page" : undefined} href="/operator/laporan#perkembangan" onClick={() => onReportSelect?.("perkembangan")}>Laporan Perkembangan</a>
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="operator-sidebar-tip">
        <strong>Sehat hari ini,<br />Produktif esok!</strong>
        <Leaf size={38} aria-hidden="true" />
      </div>
      <button className="operator-logout" type="button" onClick={logOut}>
        <LogOut size={18} />
        <span>Keluar</span>
      </button>
    </aside>
  );
}
