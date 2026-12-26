import Image from "next/image";

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-bg-leaf hero-leaf-left" aria-hidden="true" />
      <div className="hero-bg-leaf hero-leaf-right" aria-hidden="true" />
      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="hero-kicker"><i /> CATERING SEHAT KARYAWAN</span>
          <h1>Makan Sehat,<br />Kerja Lebih Hebat</h1>
          <p><strong>Menu bergizi dan rekomendasi AI, untuk hari kerja yang lebih sehat.</strong></p>
          <div className="hero-buttons">
            <a className="primary-button" href="#menu">Lihat Menu <span>→</span></a>
            <a className="outline-button" href="#tentang"><span className="play">▷</span> Kenali FitBite</a>
          </div>
        </div>
        <div className="hero-food">
          <div className="hero-foliage hero-foliage-left" aria-hidden="true" />
          <div className="hero-foliage hero-foliage-right" aria-hidden="true" />
          <div className="hero-foliage hero-foliage-bottom" aria-hidden="true" />
          <div className="hero-food-orb" aria-hidden="true" />
          <div className="hero-leaf hero-leaf-one" aria-hidden="true" />
          <div className="hero-leaf hero-leaf-two" aria-hidden="true" />
          <div className="hero-food-image-wrap">
            <Image className="hero-food-image" src="/images/hero-chicken-bowl.png" alt="Bowl ayam panggang dengan nasi, sayuran, tomat, dan telur" fill priority sizes="(max-width: 700px) 96vw, 560px" />
          </div>
          <div className="hero-cat" aria-hidden="true">
            <Image src="/images/Cheerful%20Kawaii%20Cat%20Chef%20with%20Cloche.png" alt="" fill sizes="(max-width: 700px) 62vw, 300px" />
          </div>
          <div className="handwriting">Sehat<br />itu<br />Nikmat!</div>
        </div>
      </div>
      <div className="hero-sprig sprig-one" aria-hidden="true"><span /><span /><span /></div>
    </section>
  );
}
