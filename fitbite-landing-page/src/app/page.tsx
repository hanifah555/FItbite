
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import FeatureStrip from "@/components/sections/FeatureStrip";
import AboutProfile from "@/components/sections/AboutProfile";
import AISection from "@/components/sections/AISection";
import FavoriteMenu from "@/components/sections/FavoriteMenu";
import AboutBenefits from "@/components/sections/AboutBenefits";
import FAQ from "@/components/sections/FAQ";
import ContactSection from "@/components/sections/ContactSection";

export default function Home() {
  return (
    <div className="landing-page">
      <Navbar />
      <main>
        <section className="landing-home-page" id="beranda">
          <Hero />
          <FeatureStrip />
        </section>
        <section className="landing-about-page" id="tentang">
          <AboutProfile />
          <AISection />
          <AboutBenefits />
        </section>
        <FavoriteMenu />
        <FAQ />
        <div className="landing-contact-page">
          <ContactSection />
          <Footer />
        </div>
      </main>
    </div>
  );
}
