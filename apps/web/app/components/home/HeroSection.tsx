"use client";

import React from "react";
import Link from "next/link";
import { LuGithub } from "react-icons/lu";

export function HeroSection() {
  return (
    <section className="w-full pt-20 pb-16 md:pt-32 md:pb-24 px-4 relative z-10">
      <div className="max-w-4xl mx-auto text-center space-y-6">
        {/* Badge Tag */}
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#F5F5F0] border border-[#D6D6D6] text-xs font-mono tracking-wide text-[#E60000]">
          <span className="w-2 h-2 rounded-full bg-[#E60000] animate-pulse" />
          KASHLY FINANCIAL PLATFORM
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold leading-tight tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">
          Manage Your Money <br className="hidden md:block" />
          <span className="text-[#E60000]">Proactively & Effortlessly</span>
        </h1>

        <p className="text-base md:text-lg text-[#666666] max-w-2xl mx-auto leading-relaxed">
          Simple, secure, and effective financial tracking—monitor real-time expenses, set smart budgets, and achieve financial clarity.
        </p>

        {/* CTA Group */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          {/* Primary CTA */}
          <Link
            href="/login"
            className="w-full sm:w-auto px-8 py-3.5 bg-[#E60000] text-white font-semibold hover:bg-[#B30000] hover:shadow-[0_0_25px_rgba(16,185,129,0.4)] transition-all duration-300 transform active:scale-95 text-center"
          >
            Get Started For Free
          </Link>

          {/* GitHub Secondary CTA */}
          <a
            href="https://github.com/TheMehediHQ/Kashly"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-3.5 bg-[#F5F5F0] hover:bg-[#F5F5F0] text-zinc-200 hover:text-[#000000] border border-[#D6D6D6] hover:border-[#D6D6D6] font-medium backdrop-blur-md transition-all duration-300 transform active:scale-95"
          >
            <LuGithub size={19} />
            <span>Star on GitHub</span>
          </a>
        </div>
      </div>
    </section>
  );
}
