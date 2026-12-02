"use client";

import React from "react";

export function FeaturesSection() {
  return (
    <section id="features" className="w-full py-16 md:py-24 px-4 relative z-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Powerful Core Features
          </h2>
          <p className="text-zinc-400 text-sm mt-2">Everything you need to control your cash flow</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Core Financial Tracking */}
          <div className="p-8 bg-[#121815] shadow-[4px_4px_0px_#000000] border border-[#26332D] hover:border-[#10B981]/40 transition-all duration-300 group">
            <div className="w-12 h-12 bg-[#10B981]/10 flex items-center justify-center text-[#10B981] mb-6 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-4 text-white">Core Financial Tracking</h3>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#10B981]" />
                Track income and expenses with pinpoint accuracy
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#10B981]" />
                Review categorized transaction history seamlessly
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#10B981]" />
                Measure monthly and yearly performance metrics
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#10B981]" />
                Maintain a unified, clear financial overview
              </li>
            </ul>
          </div>

          {/* Security */}
          <div className="p-8 bg-[#121815] shadow-[4px_4px_0px_#000000] border border-[#26332D] hover:border-[#2DD4BF]/40 transition-all duration-300 group">
            <div className="w-12 h-12 bg-[#2DD4BF]/10 flex items-center justify-center text-[#2DD4BF] mb-6 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-4 text-white">Secure and Dependable</h3>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#2DD4BF]" />
                Protected authentication & session handling
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#2DD4BF]" />
                Security-first backend architecture
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#2DD4BF]" />
                Straightforward interface designed for daily use
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#2DD4BF]" />
                Built for consistent long-term tracking
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
