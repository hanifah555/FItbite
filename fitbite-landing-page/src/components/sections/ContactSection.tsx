import { Mail, MessageCircle, Instagram, ArrowUpRight } from "lucide-react";

export default function ContactSection() {
  return (
    <section className="contact-section" id="kontak">
      <div className="container contact-card">
        <div className="contact-copy">
          <span className="section-eyebrow">KONTAK</span>
          <h2>Mari mulai hidup sehat bersama <em>FitBite.</em></h2>
          <p>Punya pertanyaan atau ingin bekerja sama? Hubungi kami.</p>
          <a className="contact-email" href="mailto:halo@fitbite.id"><Mail size={19} /> halo@fitbite.id <ArrowUpRight size={17} /></a>
        </div>
        <div className="contact-options">
          <div className="contact-option">
            <span className="contact-icon"><Mail size={22} /></span>
            <div><b>Email</b><p>Tanya apa saja tentang FitBite.</p><a href="mailto:halo@fitbite.id">Kirim email <span>→</span></a></div>
          </div>
          <div className="contact-option">
            <span className="contact-icon"><MessageCircle size={22} /></span>
            <div>
              <b>Kerja sama</b>
              <p>Catering sehat untuk timmu.</p>
              <a
                href="https://wa.me/6285187235912?text=Halo%20FitBite%2C%20saya%20ingin%20membahas%20kerja%20sama."
                target="_blank"
                rel="noopener noreferrer"
              >
                Chat via WhatsApp <span>→</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
