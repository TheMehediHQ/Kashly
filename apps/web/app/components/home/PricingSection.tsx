"use client";

import React from "react";
import { LuCheck, LuZap } from "react-icons/lu";

export function PricingSection() {
  const whatsappNumber = "01747874773";

  const plans = [
    {
      name: "Starter",
      credits: "10,000",
      price: "1",
      description: "Perfect for getting started",
      features: [
        "10,000 credits",
        "Basic transaction tracking",
        "Budget management",
        "Email support",
      ],
      popular: false,
    },
    {
      name: "Professional",
      credits: "20,000",
      price: "2",
      description: "Best value for regular users",
      features: [
        "20,000 credits",
        "Advanced analytics",
        "Priority support",
        "All Starter features",
      ],
      popular: true,
    },
    {
      name: "Enterprise",
      credits: "30,000",
      price: "3",
      description: "For power users and teams",
      features: [
        "30,000 credits",
        "Premium features",
        "Dedicated support",
        "All Professional features",
      ],
      popular: false,
    },
  ];

  const handleGetStarted = (credits: string, price: string) => {
    const message = encodeURIComponent(
      `Hello, I want to purchase ${credits} credits for $${price}. Please help me with the payment process.`
    );
    const whatsappLink = `https://wa.me/88${whatsappNumber}?text=${message}`;
    window.open(whatsappLink, "_blank");
  };

  return (
    <section id="pricing" className="w-full py-16 md:py-24 px-4 relative z-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 mb-2">
            Simple, Transparent Pricing
          </h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto">
            Choose the credit pack that fits your needs. No hidden fees, no subscriptions.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative backdrop-blur-xl p-6 transition-all duration-300 ${
                plan.popular
                  ? "bg-gradient-to-br from-[#10B981]/10 via-[#FFFFFF] to-[#FFFFFF] border-2 border-[#10B981]/40 shadow-[0_0_30px_rgba(16,185,129,0.15)]"
                  :"bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] hover:border-[#E2E8F0]"
              }`}
            >
              {/* Popular Badge */}
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <div className="px-4 py-1 bg-[#10B981] text-black text-xs font-bold uppercase tracking-wider">
                    Most Popular
                  </div>
                </div>
              )}

              {/* Plan Header */}
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  {plan.name}
                </h3>
                <p className="text-xs text-slate-500 mb-4">{plan.description}</p>
                
                {/* Price */}
                <div className="flex items-baseline justify-center gap-1 mb-2">
                  <span className="text-4xl font-black text-slate-900">$</span>
                  <span className={`text-5xl font-black ${
                    plan.popular ? "text-[#10B981]" : "text-white"
                  }`}>
                    {plan.price}
                  </span>
                </div>
                
                {/* Credits */}
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200">
                  <LuZap className={`w-4 h-4 ${
                    plan.popular ? "text-[#10B981]" : "text-slate-500"
                  }`} />
                  <span className="text-sm font-bold text-slate-900">
                    {plan.credits} Credits
                  </span>
                </div>
              </div>

              {/* Features List */}
              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-start gap-3">
                    <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${
                      plan.popular
                        ? "bg-[#10B981]/20 text-[#10B981]"
                        : "bg-slate-100 text-slate-500"
                    }`}>
                      <LuCheck className="w-3 h-3" />
                    </div>
                    <span className="text-sm text-slate-700">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <button
                onClick={() => handleGetStarted(plan.credits, plan.price)}
                className={`w-full py-3 font-semibold text-sm transition-all duration-300 cursor-pointer ${
                  plan.popular
                    ? "bg-[#10B981] text-black hover:bg-[#059669] hover:shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                    : "bg-slate-100 border border-slate-200 text-white hover:bg-slate-100 hover:border-slate-200"
                }`}
              >
                Get Started
              </button>
            </div>
          ))}
        </div>

        {/* Footer Note */}
        <div className="text-center mt-8">
          <p className="text-xs text-slate-500 font-mono">
            One-time payment • No subscription • Instant credit delivery
          </p>
        </div>
      </div>
    </section>
  );
}
