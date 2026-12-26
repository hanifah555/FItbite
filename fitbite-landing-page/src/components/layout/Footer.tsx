import Image from "next/image";
import { Instagram, Youtube, Mail, ArrowUpRight } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-wave" />
      <div className="container footer-main">
        <div className="footer-content">
          <a className="footer-brand" href="#beranda">
            <Image src="/images/logo-fitbite-leaf1.png" alt="FitBite" width={2048} height={768} />
            <span>Catering Sehat untuk Karyawan</span>
          </a>
          <div className="footer-middle">
            <nav className="footer-nav" aria-label="Navigasi footer">
              <a href="#beranda">Beranda</a><a href="#tentang">Tentang Kami</a><a href="#menu">Menu</a><a href="#faq">FAQ</a><a href="#kontak">Kontak</a>
            </nav>
            <a className="footer-mail" href="mailto:halo@fitbite.id"><Mail size={15} /> halo@fitbite.id</a>
          </div>
          <div className="footer-social-wrap">
            <b>Terhubung dengan FitBite</b>
            <div className="social-links">
              <span className="social-placeholder" aria-label="Instagram menunggu tautan resmi"><Instagram size={20} /></span>
              <span className="social-placeholder" aria-label="YouTube menunggu tautan resmi"><Youtube size={20} /></span>
              <a href="mailto:halo@fitbite.id" aria-label="Email FitBite"><Mail size={19} /></a>
            </div>
            <small>Instagram & YouTube: tautan resmi segera ditambahkan.</small>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} FitBite. Makan sehat, kerja lebih hebat.</span>
          <a href="#beranda">Kembali ke atas <ArrowUpRight size={14} /></a>
        </div>
      </div>
    </footer>
  );
}
