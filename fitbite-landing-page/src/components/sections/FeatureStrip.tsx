const features = [
  { icon: "❧", title: "Menu Sehat & Bergizi", detail: "untuk Produktivitas" },
  { icon: "♧", title: "AI Assistant", detail: "Rekomendasi Menu" },
  { icon: "⬟", title: "Bahan Berkualitas", detail: "& Higienis" },
  { icon: "♥", title: "Dukung Gaya Hidup", detail: "Sehat" },
];

export default function FeatureStrip() {
  return (
    <section className="feature-wrap container" aria-label="Keunggulan FitBite">
      <div className="feature-strip">
        {features.map((item) => (
          <div className="feature-item" key={item.title}>
            <span className="feature-icon">{item.icon}</span>
            <span><b>{item.title}</b><small>{item.detail}</small></span>
          </div>
        ))}
      </div>
    </section>
  );
}
