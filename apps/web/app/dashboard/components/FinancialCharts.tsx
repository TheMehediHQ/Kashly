"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { LuChartColumn, LuChartPie, LuTrendingUp } from "react-icons/lu";
import { formatBDT } from "@/app/lib/kashlyEvents";

interface CategoryBreakdownItem {
  category: string;
  amount: number;
  count: number;
  percentage: number;
}

interface MonthlyTrendItem {
  year: number;
  month: number;
  label: string;
  income: number;
  expense: number;
}

interface AnalyticsData {
  period: { month: number; year: number };
  totals: {
    income: number;
    expense: number;
    net: number;
    savingsRate: number;
  };
  categoryBreakdown: CategoryBreakdownItem[];
  monthlyTrend: MonthlyTrendItem[];
}

const DONUT_COLORS = [
  "#BDFE00",
  "#1FBFD8",
  "#F43F5E",
  "#A855F7",
  "#F59E0B",
  "#64748B",
];

interface FinancialChartsProps {
  refreshKey?: number;
}

const FinancialCharts: React.FC<FinancialChartsProps> = ({ refreshKey = 0 }) => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    axios
      .get("/api/analytics?months=6", { withCredentials: true })
      .then((res) => {
        if (active && res.data?.success) {
          setAnalytics(res.data.data);
        }
      })
      .catch((err) => {
        console.error("Analytics fetch error:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 h-72 rounded-2xl bg-slate-900/40 border border-white/10 p-5 animate-pulse" />
        <div className="lg:col-span-2 h-72 rounded-2xl bg-slate-900/40 border border-white/10 p-5 animate-pulse" />
      </div>
    );
  }

  if (!analytics) return null;

  const { totals, categoryBreakdown, monthlyTrend } = analytics;
  const maxTrendValue = Math.max(
    1,
    ...monthlyTrend.flatMap((m) => [m.income, m.expense])
  );

  // Prepare top 5 categories + "Other" bucket for clean donut chart
  const topCategories = categoryBreakdown.slice(0, 5);
  const otherExpense = categoryBreakdown
    .slice(5)
    .reduce((sum, c) => sum + c.amount, 0);
  const donutItems =
    otherExpense > 0
      ? [
          ...topCategories,
          {
            category: "Other Categories",
            amount: otherExpense,
            count: categoryBreakdown.slice(5).reduce((s, c) => s + c.count, 0),
            percentage:
              totals.expense > 0
                ? Number(((otherExpense / totals.expense) * 100).toFixed(1))
                : 0,
          },
        ]
      : topCategories;

  // Build SVG stroke-dasharray segments for donut without mutating during JSX render
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = donutItems.reduce<
    Array<{
      item: CategoryBreakdownItem;
      dash: number;
      offset: number;
      color: string;
    }>
  >((acc, item, idx) => {
    const pct = totals.expense > 0 ? item.amount / totals.expense : 0;
    const dash = pct * circumference;
    const prev = acc[acc.length - 1];
    const offset = prev ? prev.offset + prev.dash : 0;
    acc.push({
      item,
      dash,
      offset,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
    });
    return acc;
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* 6-Month Cash Flow Bar Chart */}
      <div className="lg:col-span-3 rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <LuChartColumn size={16} className="text-[#BDFE00]" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              6-Month Cash Flow
            </h2>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#BDFE00]" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              Expense
            </span>
            <span
              className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                totals.savingsRate >= 20
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : totals.savingsRate > 0
                    ? "bg-[#1FBFD8]/10 text-[#1FBFD8] border-[#1FBFD8]/30"
                    : "bg-rose-500/10 text-rose-400 border-rose-500/30"
              }`}
            >
              Savings: {totals.savingsRate}%
            </span>
          </div>
        </div>

        {/* Bars */}
        <div className="relative h-48 flex items-end justify-between gap-2 sm:gap-4 pt-6 border-b border-white/10 pb-2">
          {monthlyTrend.map((item, idx) => {
            const incomePct = Math.round((item.income / maxTrendValue) * 100);
            const expensePct = Math.round((item.expense / maxTrendValue) * 100);
            const isHovered = hoveredMonthIdx === idx;

            return (
              <div
                key={`${item.year}-${item.month}`}
                onMouseEnter={() => setHoveredMonthIdx(idx)}
                onMouseLeave={() => setHoveredMonthIdx(null)}
                className="relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
              >
                {/* Tooltip */}
                {isHovered && (
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-xl bg-[#09090b] border border-white/15 px-3 py-1.5 text-[10px] font-mono shadow-xl pointer-events-none">
                    <p className="text-white font-bold mb-0.5">
                      {item.label} {item.year}
                    </p>
                    <p className="text-[#BDFE00]">In: {formatBDT(item.income)}</p>
                    <p className="text-rose-400">Out: {formatBDT(item.expense)}</p>
                  </div>
                )}

                <div className="w-full h-full flex items-end justify-center gap-1 sm:gap-1.5 px-1">
                  <div
                    style={{ height: `${Math.max(incomePct, item.income > 0 ? 6 : 2)}%` }}
                    className={`w-3 sm:w-4 rounded-t-md transition-all duration-300 ${
                      item.income > 0
                        ? "bg-[#BDFE00] group-hover:shadow-[0_0_12px_rgba(189,254,0,0.4)]"
                        : "bg-white/5"
                    }`}
                  />
                  <div
                    style={{ height: `${Math.max(expensePct, item.expense > 0 ? 6 : 2)}%` }}
                    className={`w-3 sm:w-4 rounded-t-md transition-all duration-300 ${
                      item.expense > 0
                        ? "bg-rose-500 group-hover:shadow-[0_0_12px_rgba(244,63,94,0.4)]"
                        : "bg-white/5"
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2">
          {monthlyTrend.map((item) => (
            <div
              key={`lbl-${item.year}-${item.month}`}
              className="flex-1 text-center text-[10px] font-mono text-slate-400 uppercase"
            >
              {item.label}
            </div>
          ))}
        </div>
      </div>

      {/* Category Spending Breakdown Donut */}
      <div className="lg:col-span-2 rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <LuChartPie size={16} className="text-[#1FBFD8]" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              Spending Breakdown
            </h2>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            This Month
          </span>
        </div>

        {donutItems.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
            <LuTrendingUp size={28} className="text-slate-600 mb-2" />
            <p className="text-xs text-slate-400">
              No expense data recorded for this month yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5">
            {/* SVG Donut */}
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="transparent"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="14"
                />
                {donutSegments.map(({ item, dash, offset, color }) => (
                  <circle
                    key={item.category}
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="transparent"
                    stroke={color}
                    strokeWidth="14"
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={-offset}
                    strokeLinecap="butt"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                <span className="text-[9px] font-mono uppercase text-slate-400">
                  Spent
                </span>
                <span className="text-xs font-extrabold font-mono text-white truncate max-w-[84px]">
                  {formatBDT(totals.expense)}
                </span>
              </div>
            </div>

            {/* Category Legend */}
            <div className="w-full space-y-2.5 min-w-0">
              {donutItems.map((item, idx) => {
                const color = DONUT_COLORS[idx % DONUT_COLORS.length];
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="flex items-center gap-2 min-w-0 text-slate-200 truncate">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate">{item.category}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">
                        {item.percentage}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, item.percentage)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinancialCharts;
