"use client";

import Image from "next/image";
import { useState } from "react";

const navItems = [
  ["Beranda", "#beranda"],
  ["Tentang Kami", "#tentang"],
  ["Menu", "#menu"],
  ["FAQ", "#faq"],
  ["Kontak", "#kontak"],
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <header className="header">
      <nav className="navbar container">
        <a href="#beranda" className="brand" aria-label="FitBite beranda">
          <Image src="/fitbite-logo-leaf-new.png" alt="FitBite" width={2048} height={768} priority />
        </a>
        <button className="mobile-toggle" onClick={() => setIsOpen(!isOpen)} aria-label="Buka menu" aria-expanded={isOpen}>
          <span /><span /><span />
        </button>
        <div className={`nav-content ${isOpen ? "open" : ""}`}>
          <div className="nav-links">
            {navItems.map(([label, href]) => <a key={href} href={href} onClick={() => setIsOpen(false)}>{label}</a>)}
          </div>
          <div className="nav-actions">
            <a className="login-button" href="/login">Login <span>→</span></a>
          </div>
        </div>
      </nav>
    </header>
  );
}
