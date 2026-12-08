"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  LuWallet,
  LuTrendingUp,
  LuTrendingDown,
  LuArrowRight,
  LuClock,
  LuCreditCard,
  LuShield,
  LuZap,
  LuRefreshCw,
} from "react-icons/lu";
import { IoWallet } from "react-icons/io5";
import FinancialCharts from "./components/FinancialCharts";
import { formatBDT, KASHLY_DATA_UPDATED_EVENT } from "@/app/lib/kashlyEvents";

type Summary = {
  thisMonthIncome: number;
  thisMonthExpense: number;
  incomeTransactions: number;
  expenseTransactions: number;
};

type Balance = {
  balance: number;
};

type Transaction = {
  _id: string;
  amount: number;
  category: string;
  transactionType: "income" | "expense";
  date: string;
};

const DashboardPage = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary>({
    thisMonthIncome: 0,
    thisMonthExpense: 0,
    incomeTransactions: 0,
    expenseTransactions: 0,
  });
  const [balance, setBalance] = useState<Balance>({ balance: 0 });
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const res = await axios.get("/api/dashboard");
        if (!active) return;

        setFetchError(null);
        const payload = res.data?.data;
        if (payload?.summary) setSummary(payload.summary);
        if (typeof payload?.balance === "number") {
          setBalance({ balance: payload.balance });
        }
        if (Array.isArray(payload?.recentTransactions)) {
          setRecentTxns(payload.recentTransactions);
        }
      } catch {
        if (active) {
          setFetchError("Could not load your latest financial summary.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    const onDataUpdated = () => setRefreshKey((prev) => prev + 1);
    window.addEventListener(KASHLY_DATA_UPDATED_EVENT, onDataUpdated);
    return () => {
      window.removeEventListener(KASHLY_DATA_UPDATED_EVENT, onDataUpdated);
    };
  }, []);

  const formatCurrency = (amount: number) => formatBDT(amount);

  const currentMonth = new Date().toLocaleString("default", { month: "long" });
  const currentYear = new Date().getFullYear();

  return (
    <div className="w-full min-h-screen p-3 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#ECFDF5] border border-[#059669]/20 text-xs font-mono tracking-wide text-[#059669] mb-2.5">
            <span className="w-2 h-2 rounded-full bg-[#059669] animate-pulse" />
            DASHBOARD OVERVIEW
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#0F172A]">
            Welcome back,{" "}
            <span className="text-[#059669]">{user?.fullName || "User"}</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Here&apos;s your financial summary for {currentMonth} {currentYear}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/wallet"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#059669] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#047857] hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all active:scale-95"
          >
            <LuZap size={14} />
            New Transaction
          </Link>
        </div>
      </div>

      {/* Error Retry Banner */}
      {fetchError && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshKey((prev) => prev + 1);
            }}
            className="inline-flex items-center gap-1.5 bg-rose-500/20 px-3 py-1.5 font-semibold text-[#0F172A] hover:bg-rose-500/30 transition-colors cursor-pointer"
          >
            <LuRefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <>
            {/* Balance Skeleton */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#059669]/10 via-[#FFFFFF] to-[#FFFFFF] border border-[#059669]/30 p-5 shadow-[4px_4px_0px_#E2E8F0]">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-20 bg-[#F8FAFC] animate-pulse" />
                <div className="w-8 h-8 bg-[#ECFDF5] animate-pulse" />
              </div>
              <div className="h-8 w-32 bg-[#F8FAFC] animate-pulse" />
              <div className="h-2 w-24 bg-[#F8FAFC] animate-pulse mt-2" />
            </div>

            {/* Income Skeleton */}
            <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-24 bg-[#F8FAFC] animate-pulse" />
                <div className="w-8 h-8 bg-emerald-500/10 animate-pulse" />
              </div>
              <div className="h-8 w-28 bg-[#F8FAFC] animate-pulse" />
              <div className="h-2 w-20 bg-[#F8FAFC] animate-pulse mt-2" />
            </div>

            {/* Expense Skeleton */}
            <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-24 bg-[#F8FAFC] animate-pulse" />
                <div className="w-8 h-8 bg-rose-500/10 animate-pulse" />
              </div>
              <div className="h-8 w-28 bg-[#F8FAFC] animate-pulse" />
              <div className="h-2 w-20 bg-[#F8FAFC] animate-pulse mt-2" />
            </div>

            {/* Credits Skeleton */}
            <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-20 bg-[#F8FAFC] animate-pulse" />
                <div className="w-8 h-8 bg-[#ECFDF5] animate-pulse" />
              </div>
              <div className="h-8 w-16 bg-[#F8FAFC] animate-pulse" />
              <div className="h-2 w-28 bg-[#F8FAFC] animate-pulse mt-2" />
            </div>
          </>
        ) : (
          <>
            {/* Balance */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#059669]/10 via-[#FFFFFF] to-[#FFFFFF] border border-[#059669]/30 p-5 shadow-[4px_4px_0px_#E2E8F0]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#64748B]">
                  Total Balance
                </span>
                <div className="w-8 h-8 bg-[#ECFDF5] flex items-center justify-center text-[#059669]">
                  <IoWallet size={16} />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
                {formatCurrency(balance.balance)}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] mt-1">
                All time net balance
              </p>
            </div>

            {/* Income */}
            <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#64748B]">
                  Monthly Income
                </span>
                <div className="w-8 h-8 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <LuTrendingUp size={16} />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-400 tracking-tight">
                {formatCurrency(summary.thisMonthIncome)}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] mt-1">
                {summary.incomeTransactions} transactions
              </p>
            </div>

            {/* Expense */}
            <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#64748B]">
                  Monthly Expense
                </span>
                <div className="w-8 h-8 bg-rose-500/10 flex items-center justify-center text-rose-400">
                  <LuTrendingDown size={16} />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-rose-400 tracking-tight">
                {formatCurrency(summary.thisMonthExpense)}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] mt-1">
                {summary.expenseTransactions} transactions
              </p>
            </div>

            {/* Credits */}
            <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#64748B]">
                  Credits Left
                </span>
                <div className="w-8 h-8 bg-[#ECFDF5] flex items-center justify-center text-[#059669]">
                  <LuCreditCard size={16} />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-[#059669] tracking-tight">
                {user?.credits ?? 0}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] mt-1">
                {user?.credits < 50 ? "Running low — contact admin" : "Per txn: 1 credit"}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Analytics Charts */}
      <FinancialCharts refreshKey={refreshKey} />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2 bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <LuClock size={16} className="text-[#059669]" />
              <h2 className="text-sm font-bold text-[#0F172A] uppercase tracking-wider font-mono">
                Recent Transactions
              </h2>
            </div>
            <Link
              href="/dashboard/wallet"
              className="text-xs text-[#059669] hover:underline font-mono flex items-center gap-1"
            >
              View all <LuArrowRight size={12} />
            </Link>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 animate-pulse">
                  <div className="h-10 w-10 bg-[#F8FAFC]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 bg-[#F8FAFC]" />
                    <div className="h-2 w-16 bg-[#F8FAFC]" />
                  </div>
                  <div className="h-4 w-20 bg-[#F8FAFC]" />
                </div>
              ))
            ) : recentTxns.length > 0 ? (
              recentTxns.map((txn) => (
                <div
                  key={txn._id}
                  className="flex items-center gap-4 p-4 hover:bg-[#ECFDF5] transition-colors"
                >
                  <div
                    className={`h-10 w-10 flex items-center justify-center shrink-0 ${
                      txn.transactionType === "income"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {txn.transactionType === "income" ? (
                      <LuTrendingUp size={18} />
                    ) : (
                      <LuTrendingDown size={18} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">
                      {txn.category}
                    </p>
                    <p className="text-xs text-[#64748B] font-mono">
                      {txn.date}
                    </p>
                  </div>
                  <p
                    className={`text-sm font-bold font-mono ${
                      txn.transactionType === "income"
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {txn.transactionType === "income" ? "+" : "-"}
                    {formatCurrency(txn.amount)}
                  </p>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <LuWallet size={32} className="mx-auto text-zinc-600 mb-3" />
                <p className="text-sm text-[#64748B]">No transactions yet</p>
                <Link
                  href="/dashboard/wallet"
                  className="text-xs text-[#059669] hover:underline mt-2 inline-block"
                >
                  Add your first transaction
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
            <h2 className="text-sm font-bold text-[#0F172A] uppercase tracking-wider font-mono mb-4 flex items-center gap-2">
              <LuZap size={14} className="text-[#059669]" />
              Quick Actions
            </h2>
            <div className="space-y-2">
              <Link
                href="/dashboard/wallet"
                className="flex items-center gap-3 p-3 bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#ECFDF5] hover:border-[#059669]/30 transition-all group"
              >
                <div className="w-8 h-8 bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                  <LuTrendingUp size={14} />
                </div>
                <span className="text-sm font-medium text-[#64748B] group-hover:text-[#0F172A] transition-colors">
                  Add Income
                </span>
              </Link>
              <Link
                href="/dashboard/wallet"
                className="flex items-center gap-3 p-3 bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#ECFDF5] hover:border-[#059669]/30 transition-all group"
              >
                <div className="w-8 h-8 bg-rose-500/10 flex items-center justify-center text-rose-400 group-hover:scale-110 transition-transform">
                  <LuTrendingDown size={14} />
                </div>
                <span className="text-sm font-medium text-[#64748B] group-hover:text-[#0F172A] transition-colors">
                  Add Expense
                </span>
              </Link>
              <Link
                href="/dashboard/budgets"
                className="flex items-center gap-3 p-3 bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#ECFDF5] hover:border-[#059669]/30 transition-all group"
              >
                <div className="w-8 h-8 bg-[#ECFDF5] flex items-center justify-center text-[#059669] group-hover:scale-110 transition-transform">
                  <LuWallet size={14} />
                </div>
                <span className="text-sm font-medium text-[#64748B] group-hover:text-[#0F172A] transition-colors">
                  Set Budget
                </span>
              </Link>
            </div>
          </div>

          {/* Account Info */}
          <div className="bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] border border-[#E2E8F0] p-5">
            <h2 className="text-sm font-bold text-[#0F172A] uppercase tracking-wider font-mono mb-4 flex items-center gap-2">
              <LuShield size={14} className="text-[#059669]" />
              Account
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#64748B] font-mono">Role</span>
                <span
                  className={`text-xs font-bold font-mono px-2 py-0.5 ${
                    user?.role === "admin"
                      ? "bg-[#ECFDF5] text-[#059669] border border-[#059669]/30"
                      : "bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]"
                  }`}
                >
                  {user?.role?.toUpperCase() || "USER"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#64748B] font-mono">Email</span>
                <span className="text-xs text-[#64748B] font-mono truncate max-w-[140px]">
                  {user?.email || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#64748B] font-mono">Status</span>
                <span className="text-xs font-bold font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  ACTIVE
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
