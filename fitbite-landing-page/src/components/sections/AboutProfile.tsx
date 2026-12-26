import Image from "next/image";

export default function AboutProfile() {
  return (
    <section className="profile-section">
      <div className="container profile-grid">
        <div className="profile-copy">
          <span className="section-eyebrow">MENGENAL FITBITE</span>
          <h2>Catering sehat untuk <em>hari kerja lebih baik.</em></h2>
          <p className="profile-lead">
            Menu bergizi, info nutrisi, dan rekomendasi AI dalam satu tempat.
          </p>
          <a className="primary-button" href="#cara-kerja">Lihat Cara Kerja <span>→</span></a>
        </div>
        <div className="profile-visual">
          <div className="profile-orbit orbit-one" />
          <div className="profile-orbit orbit-two" />
          <div className="profile-stat stat-top"><span>🥗</span><div><b>Menu bergizi</b><small>Pilihan lebih sehat</small></div></div>
          <div className="profile-center">
            <Image
              src="/images/fibi-cat-ai.png"
              alt="Fibi, asisten AI FitBite"
              width={320}
              height={223}
              loading="eager"
            />
          </div>
          <div className="profile-stat stat-bottom"><span>✦</span><div><b>Rekomendasi AI</b><small>Sesuai kebutuhanmu</small></div></div>
          <span className="profile-leaf leaf-a" aria-hidden="true" />
          <span className="profile-leaf leaf-b" aria-hidden="true" />
        </div>
      </div>
      <div className="container profile-values">
        <article><span>01</span><div><b>Pilihan lebih sehat</b><p>Menu bergizi untuk karyawan.</p></div></article>
        <article><span>02</span><div><b>Info lebih jelas</b><p>Lihat nutrisi dan alergen.</p></div></article>
        <article><span>03</span><div><b>Rekomendasi personal</b><p>Temukan menu dengan bantuan AI.</p></div></article>
      </div>
    </section>
  );
}
