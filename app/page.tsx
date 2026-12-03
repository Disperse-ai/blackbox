"use client";
import Navbar from "@/components/layout/navbar";
import HeroSection from "@/components/sections/hero-section";
import BenefitsSection from "@/components/sections/benefits-section";
import HowItWorksSection from "@/components/sections/how-it-works-section";
import CaseStudiesSection from "@/components/sections/case-studies-section";
import FaqSection from "@/components/sections/faq-section";
import CtaSection from "@/components/sections/cta-section";
import Footer from "@/components/layout/footer";
import { CollapseSection } from "@/components/sections/collapse-section";

export default function Home() {
  return (
    <div className="min-h-screen" style={{ background: "var(--color-bg)" }}>
      <Navbar />
      <main>
        <HeroSection />
        <CollapseSection />
        <BenefitsSection />
        <HowItWorksSection />
        <CaseStudiesSection />
        <FaqSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
