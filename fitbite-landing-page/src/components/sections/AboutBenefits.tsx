import Image from "next/image";

const benefits = [
  { icon: "◈", title: "Info Nutrisi", text: "Kalori, protein, dan alergen." },
  { icon: "✦", title: "Rekomendasi AI", text: "Sesuai profil dan kebutuhanmu." },
  { icon: "✓", title: "Lebih Praktis", text: "Menu sehat dalam satu platform." },
];

export default function AboutBenefits() {
  return (
    <section className="about-section" id="keunggulan">
      <span className="about-decor about-decor-left" aria-hidden="true" />
      <span className="about-decor about-decor-right" aria-hidden="true" />
      <span className="about-decor about-decor-bottom" aria-hidden="true" />
      <div className="container about-layout">
        <div className="about-intro">
          <span className="about-leaf">❧</span>
          <h2>Sehat jadi lebih mudah.</h2>
          <p>Pilih menu, cek nutrisi, dapatkan rekomendasi.</p>
          <a className="primary-button about-button" href="#menu">Jelajahi Menu <span>→</span></a>
        </div>
        <div className="about-mascot" aria-hidden="true">
          <Image
            src="/images/Cheerful%20Kawaii%20Cat%20Chef%20with%20Cloche.png"
            alt=""
            fill
            sizes="(max-width: 700px) 70vw, 230px"
          />
        </div>
        <div className="benefit-cards">
          {benefits.map((benefit) => (
            <article className="about-card" key={benefit.title}>
              <span className="about-card-icon">{benefit.icon}</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.text}</p>
            </article>
          ))}
        </div>
        <div className="about-handwriting">Makan Baik<br />Mulai dari<br />Pilihanmu!</div>
      </div>
    </section>
  );
}
