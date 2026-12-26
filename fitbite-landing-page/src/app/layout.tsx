import type { Metadata } from "next";
import "./globals.scss";
import AuthToast from "@/components/feedback/AuthToast";
import BackendErrorToast from "@/components/feedback/BackendErrorToast";
import PortalGuard from "@/components/auth/PortalGuard";

export const metadata: Metadata = {
  title: "FitBite | Makan Sehat, Kerja Lebih Hebat",
  description: "Catering sehat untuk karyawan dengan rekomendasi menu dari AI FitBite.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><AuthToast /><BackendErrorToast /><PortalGuard>{children}</PortalGuard></body></html>;
}
