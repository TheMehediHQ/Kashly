"use client";

import React from "react";

export function HowItWorksSection() {
  return (
    <section className="w-full py-16 md:py-24 px-4 relative z-10">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            How It Works
          </h2>
          <p className="text-slate-500 text-sm mt-2">Get started in 4 simple steps</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
          {/* Step 1 */}
          <div className="relative">
            <div className="p-6 bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] hover:border-[#10B981]/40 transition-all duration-300 group h-full">
              <div className="w-12 h-12 bg-[#10B981]/10 flex items-center justify-center text-[#10B981] mb-4 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="text-[#10B981] font-mono text-xs mb-2">STEP 01</div>
              <h3 className="text-lg font-semibold mb-2 text-slate-900">Create Account</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Sign up for free in seconds. No credit card required.
              </p>
            </div>
            <div className="hidden md:block absolute top-1/2 -right-3 transform -translate-y-1/2 text-[#10B981]/40 z-10">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </div>

          {/* Step 2 */}
          <div className="relative">
            <div className="p-6 bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] hover:border-[#10B981]/40 transition-all duration-300 group h-full">
              <div className="w-12 h-12 bg-[#10B981]/10 flex items-center justify-center text-[#10B981] mb-4 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <div className="text-[#10B981] font-mono text-xs mb-2">STEP 02</div>
              <h3 className="text-lg font-semibold mb-2 text-slate-900">Add Transactions</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Record your income and expenses with categories.
              </p>
            </div>
            <div className="hidden md:block absolute top-1/2 -right-3 transform -translate-y-1/2 text-[#10B981]/40 z-10">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </div>

          {/* Step 3 */}
          <div className="relative">
            <div className="p-6 bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] hover:border-[#10B981]/40 transition-all duration-300 group h-full">
              <div className="w-12 h-12 bg-[#10B981]/10 flex items-center justify-center text-[#10B981] mb-4 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="text-[#10B981] font-mono text-xs mb-2">STEP 03</div>
              <h3 className="text-lg font-semibold mb-2 text-slate-900">Set Budgets</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Create spending limits for different categories.
              </p>
            </div>
            <div className="hidden md:block absolute top-1/2 -right-3 transform -translate-y-1/2 text-[#10B981]/40 z-10">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </div>

          {/* Step 4 */}
          <div className="relative">
            <div className="p-6 bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] hover:border-[#2DD4BF]/40 transition-all duration-300 group h-full">
              <div className="w-12 h-12 bg-[#2DD4BF]/10 flex items-center justify-center text-[#2DD4BF] mb-4 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="text-[#2DD4BF] font-mono text-xs mb-2">STEP 04</div>
              <h3 className="text-lg font-semibold mb-2 text-slate-900">Track Progress</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Monitor your financial health with real-time insights.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
