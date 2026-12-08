"use client";

import React from "react";
import { HeroSection } from "./components/home/HeroSection";
import { FeaturesSection } from "./components/home/FeaturesSection";
import { HowItWorksSection } from "./components/home/HowItWorksSection";
import { AppPreviewSection } from "./components/home/AppPreviewSection";
import { WhyChooseSection } from "./components/home/WhyChooseSection";
import { FAQSection } from "./components/home/FAQSection";
import { PricingSection } from "./components/home/PricingSection";

export function HomePageClient() {
  return (
    <main className="flex-1 w-full bg-[#0A0E0C] text-white min-h-screen relative overflow-hidden font-sans selection:bg-[#10B981] selection:text-black">
      {/* Background Radial Glow Effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-[#10B981]/10 blur-[140px] pointer-events-none rounded-full" />
      <div className="absolute top-[40%] right-[-10%] w-[500px] h-[400px] bg-[#2DD4BF]/10 blur-[160px] pointer-events-none rounded-full" />

      {/* Sections */}
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <AppPreviewSection />
      <PricingSection />
      <WhyChooseSection />
      <FAQSection />
    </main>
  );
}
