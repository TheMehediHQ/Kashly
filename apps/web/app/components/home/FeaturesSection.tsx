"use client";

import React from "react";

export function FeaturesSection() {
  return (
    <section id="features" className="w-full py-16 md:py-24 px-4 relative z-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#000000]">
            Powerful Core Features
          </h2>
          <p className="text-[#666666] text-sm mt-2">Everything you need to control your cash flow</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Core Financial Tracking */}
          <div className="p-8 bg-[#FFFFFF] shadow-[4px_4px_0px_#D6D6D6] border border-[#D6D6D6] hover:border-[#E60000]/40 transition-all duration-300 group">
            <div className="w-12 h-12 bg-[#FFEDED] flex items-center justify-center text-[#E60000] mb-6 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-4 text-[#000000]">Core Financial Tracking</h3>
            <ul className="space-y-3 text-sm text-[#666666]">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Track income and expenses with pinpoint accuracy
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Review categorized transaction history seamlessly
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Measure monthly and yearly performance metrics
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Maintain a unified, clear financial overview
              </li>
            </ul>
          </div>

          {/* Security */}
          <div className="p-8 bg-[#FFFFFF] shadow-[4px_4px_0px_#D6D6D6] border border-[#D6D6D6] hover:border-[#E60000]/40 transition-all duration-300 group">
            <div className="w-12 h-12 bg-[#FFEDED] flex items-center justify-center text-[#E60000] mb-6 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-4 text-[#000000]">Secure and Dependable</h3>
            <ul className="space-y-3 text-sm text-[#666666]">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Protected authentication & session handling
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Security-first backend architecture
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Straightforward interface designed for daily use
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E60000]" />
                Built for consistent long-term tracking
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
