import Image from "next/image";

const questions = [
  ["Apa itu FitBite?", "Catering sehat dengan info nutrisi untuk karyawan."],
  ["Apa fungsi Fibi AI?", "Membantu memilih menu sesuai kebutuhanmu."],
  ["Menu apa saja yang tersedia?", "Lihat menu harian sesuai ketersediaan dapur."],
];

export default function FAQ() {
  return (
    <section className="faq-section" id="faq">
      <div className="container faq-inner">
        <div><span className="section-label">PUNYA PERTANYAAN?</span><h2>Yang sering<br />ditanyakan.</h2></div>
        <div className="faq-list">
          <div className="faq-mascot">
            <Image
              src="/images/fibi-orders-cat.png"
              alt="Fibi, maskot FitBite"
              fill
              sizes="(max-width: 700px) 220px, 290px"
            />
          </div>
          {questions.map(([q, a]) => <details key={q}><summary>{q}<span aria-hidden="true" /></summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>
  );
}
