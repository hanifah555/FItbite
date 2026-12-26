import Image from "next/image";
import { SlidersHorizontal, UtensilsCrossed, UserRound } from "lucide-react";

const steps = [
  { number: "01", title: "Atur profil", text: "Masukkan preferensi dan alergi.", icon: UserRound },
  { number: "02", title: "Pilih kebutuhan", text: "Sebutkan selera atau targetmu.", icon: SlidersHorizontal },
  { number: "03", title: "Temukan menu", text: "Lihat rekomendasi yang tersedia.", icon: UtensilsCrossed },
];

export default function AISection() {
  return (
    <section className="ai-section" id="cara-kerja">
      <div className="container ai-layout">
        <div className="ai-intro">
          <div className="ai-mascot" aria-hidden="true">
            <Image
              src="/images/cheerful-cafe-cat-mascot.png"
              alt=""
              fill
              sizes="(max-width: 700px) 96px, (max-width: 900px) 200px, 280px"
            />
          </div>
          <div className="ai-copy">
            <span className="section-eyebrow">LEBIH PERSONAL DENGAN AI</span>
            <h2>Rekomendasi menu yang <em>pas untukmu.</em></h2>
            <p>Ceritakan kebutuhanmu. Fibi bantu pilih dari menu yang tersedia.</p>
            <a className="outline-button" href="#kontak">Hubungi Kami <span>→</span></a>
          </div>
        </div>
        <div className="ai-panel">
          <div className="ai-panel-head"><span className="ai-pulse" /> FITBITE AI ASSISTANT <span className="ai-tag">SMART MENU</span></div>
          <div className="ai-message ai-user">Menu makan siang tinggi protein?</div>
          <div className="ai-message ai-response">
            <b>Coba Salad Ayam Segar</b>
            <p>350 kkal · 35g protein</p>
            <div className="ai-chips"><span>Info nutrisi</span><span>Preferensimu</span></div>
          </div>
          <div className="ai-panel-foot"><span>✦</span> Rekomendasi dari menu tersedia</div>
        </div>
      </div>
      <div className="container ai-steps">
        {steps.map(({ number, title, text, icon: Icon }) => (
          <article key={number}>
            <span className="ai-step-number" aria-hidden="true">{number}</span>
            <div className="ai-step-copy"><b>{title}</b><p>{text}</p></div>
            <span className="ai-step-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
          </article>
        ))}
      </div>
    </section>
  );
}
