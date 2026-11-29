/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import axios from "axios";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import {
  FiArrowUpRight,
  FiArrowDownLeft,
  FiX,
  FiEdit2,
  FiTrash2,
  FiRefreshCw,
  FiSearch,
  FiDownload,
} from "react-icons/fi";
import Swal from "sweetalert2";
import EditTransactionModal from "./EditTransactionModal";
import toast from "react-hot-toast";

const ALL_CATEGORIES = [
  "Salary",
  "Business Income",
  "Freelancing",
  "Tuition",
  "Commission",
  "Bonus",
  "Rental Income",
  "Agriculture/Farming",
  "Other Income",
  "House Rent",
  "Utilities",
  "Mobile & Internet",
  "Loan/EMI",
  "Subscriptions",
  "Groceries",
  "Dining",
  "Tea",
  "Transport",
  "Healthcare",
  "Personal Care",
  "Cosmetics",
  "Haircut",
  "Beard Care",
  "Education",
  "Family Support",
  "Clothing",
  "Shoes",
  "Shopping",
  "Gadgets",
  "Gifts",
  "Entertainment",
  "Travel",
  "Religious/Charity",
  "Donation (3% Income)",
  "Quantum Programme",
  "Etiman",
  "Qurbani (5% Income)",
  "Savings (10% Income)",
  "Emergency Fund",
  "Investment",
  "Miscellaneous",
];

const PAYMENT_METHODS = ["Cash", "bKash", "Nagad", "Rocket", "Bank", "Card", "Other"];

interface Transaction {
  _id: string;
  userId: string;
  amount: number;
  category: string;
  method: string;
  date: string;
  time: string;
  note: string;
  attachment?: string;
  transactionType: "income" | "expense";
  createdAt: { $date: string };
}

type TransactionFilter = "all" | "income" | "expense";

interface TransactionHistoryProps {
  refreshKey: number;
  onRefresh: () => void;
}

const TransactionHistory: React.FC<TransactionHistoryProps> = ({
  refreshKey,
  onRefresh,
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<{ thisMonthIncome: number; thisMonthExpense: number; incomeTransactions: number; expenseTransactions: number } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedImg, setSelectedImg] = useState<string | null>(null);
  const [type, setType] = useState<TransactionFilter>("all");
  const [month, setMonth] = useState<string>("");
  const [year, setYear] = useState<string>(new Date().getFullYear().toString());
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const buildFilterParams = (
    filterType: TransactionFilter,
    filterMonth: string,
    filterYear: string,
    filterSearch: string,
    filterCategory: string,
    filterMethod: string,
    pageNum: number,
    limitNum = 20
  ) => {
    const params = new URLSearchParams({
      type: filterType,
      page: String(pageNum),
      limit: String(limitNum),
    });
    if (filterMonth) params.append("month", filterMonth);
    if (filterYear) params.append("year", filterYear);
    if (filterSearch) params.append("search", filterSearch);
    if (filterCategory && filterCategory !== "all") params.append("category", filterCategory);
    if (filterMethod && filterMethod !== "all") params.append("method", filterMethod);
    return params.toString();
  };

  const fetchTransactions = async (
    filterType: TransactionFilter = "all",
    filterMonth = "",
    filterYear = "",
    pageNum = 1,
    filterSearch = debouncedSearch,
    filterCategory = categoryFilter,
    filterMethod = methodFilter
  ) => {
    try {
      if (pageNum === 1) setIsRefreshing(true);
      else setIsLoadingMore(true);

      const qs = buildFilterParams(
        filterType,
        filterMonth,
        filterYear,
        filterSearch,
        filterCategory,
        filterMethod,
        pageNum,
        20
      );

      const res = await axios.get(`/api/transactions?${qs}`, { withCredentials: true });
      if (pageNum === 1) {
        setTransactions(res.data.data);
      } else {
        setTransactions((prev) => [...prev, ...res.data.data]);
      }
      setHasMore(res.data.hasMore);
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setIsLoadingMore(false);
    }
  };

  const fetchSummary = async (filterMonth = "", filterYear = "") => {
    try {
      let url = `/api/summary`;
      const params = new URLSearchParams();

      if (filterMonth) {
        params.append("month", filterMonth);
      }
      if (filterYear) {
        params.append("year", filterYear);
      }

      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const res = await axios.get(url, { withCredentials: true });
      setSummary(res.data.data);
    } catch (error) {
      console.error("Failed to fetch summary:", error);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
    fetchTransactions(type, month, year, 1, debouncedSearch, categoryFilter, methodFilter);
    fetchSummary(month, year);
  }, [type, month, year, debouncedSearch, categoryFilter, methodFilter, refreshKey]);

  const loadMore = () => {
    if (!isLoadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchTransactions(type, month, year, nextPage, debouncedSearch, categoryFilter, methodFilter);
    }
  };

  const handleExportCSV = async () => {
    try {
      setIsExporting(true);
      const qs = buildFilterParams(
        type,
        month,
        year,
        debouncedSearch,
        categoryFilter,
        methodFilter,
        1,
        1000
      );
      const res = await axios.get(`/api/transactions?${qs}`, { withCredentials: true });
      const rows: Transaction[] = res.data?.data || [];
      if (rows.length === 0) {
        toast.error("No transactions to export for the current filters.");
        return;
      }

      const escapeCSV = (val: unknown) => {
        const str = String(val ?? "");
        return `"${str.replace(/"/g, '""')}"`;
      };

      const header = ["Date", "Time", "Type", "Category", "Method", "Amount (BDT)", "Note"];
      const csvLines = [
        header.join(","),
        ...rows.map((r) =>
          [
            escapeCSV(r.date),
            escapeCSV(r.time),
            escapeCSV(r.transactionType),
            escapeCSV(r.category),
            escapeCSV(r.method),
            r.amount,
            escapeCSV(r.note),
          ].join(",")
        ),
      ];

      const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kashly-transactions-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} transactions`);
    } catch {
      toast.error("Failed to export CSV");
    } finally {
      setIsExporting(false);
    }
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingTransactionId(transaction._id);
    setSelectedTransaction(transaction);
    setIsEditModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: "Confirm Deletion",
      text: "This transaction will be permanently removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#334155",
      background: "#0B0F17",
      color: "#ffffff",
      confirmButtonText: "Yes, delete it!",
    });

    if (!result.isConfirmed) return;

    try {
      const res = await axios.delete(
        `/api/transactions/${id}`,
        { withCredentials: true },
      );

      if (res.data.success) {
        toast.success("Transaction deleted successfully");
        setPage(1);
        onRefresh();
        fetchTransactions(type, month, year, 1, debouncedSearch, categoryFilter, methodFilter);
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to delete transaction");
    }
  };

  if (loading && transactions.length === 0) {
    return (
      <div className="w-full space-y-6">
        <div className="space-y-3">
          <div className="h-8 w-56 rounded-xl bg-white/10 animate-pulse" />
          <div className="h-4 w-64 rounded-lg bg-white/5 animate-pulse" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-32 rounded-2xl bg-white/5 border border-white/10 animate-pulse" />
          <div className="h-32 rounded-2xl bg-white/5 border border-white/10 animate-pulse" />
        </div>

        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-white/10 bg-slate-900/40 p-5 animate-pulse flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-white/10" />
                <div className="space-y-2">
                  <div className="h-3 w-16 rounded bg-white/10" />
                  <div className="h-5 w-28 rounded bg-white/10" />
                </div>
              </div>
              <div className="h-6 w-20 rounded bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* IMAGE PREVIEW MODAL */}
      {selectedImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md"
          onClick={() => setSelectedImg(null)}
        >
          <button
            className="absolute right-4 top-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20 transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedImg(null);
            }}
          >
            <FiX size={24} />
          </button>

          <div
            className="relative h-[85vh] w-[90vw] max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={selectedImg}
              alt="preview"
              fill
              className="object-contain"
              sizes="100vw"
              priority
            />
          </div>

          <p className="absolute bottom-5 text-xs font-mono text-slate-400">
            Click outside to close preview
          </p>
        </div>
      )}

      {/* HEADER & FILTERS */}
      <div className="mb-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Transaction History
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Detailed breakdown of recent cash flows
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* TYPE FILTER */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
              <button
                onClick={() => setType("all")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  type === "all"
                    ? "bg-[#BDFE00] text-black shadow-[0_0_15px_rgba(189,254,0,0.2)]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setType("income")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  type === "income"
                    ? "bg-[#BDFE00] text-black shadow-[0_0_15px_rgba(189,254,0,0.2)]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Income
              </button>
              <button
                onClick={() => setType("expense")}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  type === "expense"
                    ? "bg-[#BDFE00] text-black shadow-[0_0_15px_rgba(189,254,0,0.2)]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Expense
              </button>
            </div>

            {/* MONTH & YEAR DROPDOWNS */}
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-white/10 bg-white/5 text-white focus:outline-none focus:border-[#BDFE00]/60 transition-colors cursor-pointer"
            >
              <option value="" className="bg-[#0B0F17] text-white">All Months</option>
              <option value="1" className="bg-[#0B0F17] text-white">January</option>
              <option value="2" className="bg-[#0B0F17] text-white">February</option>
              <option value="3" className="bg-[#0B0F17] text-white">March</option>
              <option value="4" className="bg-[#0B0F17] text-white">April</option>
              <option value="5" className="bg-[#0B0F17] text-white">May</option>
              <option value="6" className="bg-[#0B0F17] text-white">June</option>
              <option value="7" className="bg-[#0B0F17] text-white">July</option>
              <option value="8" className="bg-[#0B0F17] text-white">August</option>
              <option value="9" className="bg-[#0B0F17] text-white">September</option>
              <option value="10" className="bg-[#0B0F17] text-white">October</option>
              <option value="11" className="bg-[#0B0F17] text-white">November</option>
              <option value="12" className="bg-[#0B0F17] text-white">December</option>
            </select>

            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-white/10 bg-white/5 text-white focus:outline-none focus:border-[#BDFE00]/60 transition-colors cursor-pointer"
            >
              {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                <option key={y} value={y.toString()} className="bg-[#0B0F17] text-white">
                  {y}
                </option>
              ))}
            </select>

            {/* ACTION BUTTONS */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCSV}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
                title="Export filtered transactions as CSV"
              >
                <FiDownload size={14} className="text-[#BDFE00]" />
                <span>{isExporting ? "Exporting..." : "CSV"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  fetchTransactions(type, month, year, 1, debouncedSearch, categoryFilter, methodFilter);
                }}
                disabled={isRefreshing}
                className="p-2.5 rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
                title="Refresh Transactions"
              >
                <FiRefreshCw className={isRefreshing ? "animate-spin" : ""} size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* SEARCH, CATEGORY & PAYMENT METHOD BAR */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <FiSearch
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search note, category, method, or amount..."
              className="w-full rounded-xl border border-white/10 bg-white/5 pl-10 pr-9 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#BDFE00]/60 transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <FiX size={14} />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2.5 text-xs font-semibold rounded-xl border border-white/10 bg-white/5 text-white focus:outline-none focus:border-[#BDFE00]/60 transition-colors cursor-pointer"
          >
            <option value="all" className="bg-[#0B0F17] text-white">
              All Categories
            </option>
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="bg-[#0B0F17] text-white">
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="flex-1 px-3 py-2.5 text-xs font-semibold rounded-xl border border-white/10 bg-white/5 text-white focus:outline-none focus:border-[#BDFE00]/60 transition-colors cursor-pointer"
            >
              <option value="all" className="bg-[#0B0F17] text-white">
                All Methods
              </option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m} className="bg-[#0B0F17] text-white">
                  {m}
                </option>
              ))}
            </select>

            {(searchInput || categoryFilter !== "all" || methodFilter !== "all" || type !== "all" || month) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  setCategoryFilter("all");
                  setMethodFilter("all");
                  setType("all");
                  setMonth("");
                }}
                className="px-3 py-2.5 text-xs font-semibold rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer shrink-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      {summary && (
        <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* INCOME CARD */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#BDFE00] mb-1">
                  Total Income
                </p>
                <p className="text-3xl font-extrabold text-[#BDFE00] font-mono">
                  ৳{summary.thisMonthIncome.toLocaleString()}
                </p>
                <p className="text-xs font-mono text-slate-400 mt-2">
                  {summary.incomeTransactions} transaction{summary.incomeTransactions !== 1 ? 's' : ''}
                </p>
              </div>
              <div className="text-[#BDFE00]/20 text-5xl">
                <FiArrowUpRight size={44} />
              </div>
            </div>
          </div>

          {/* EXPENSE CARD */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400 mb-1">
                  Total Expense
                </p>
                <p className="text-3xl font-extrabold text-rose-400 font-mono">
                  ৳{summary.thisMonthExpense.toLocaleString()}
                </p>
                <p className="text-xs font-mono text-slate-400 mt-2">
                  {summary.expenseTransactions} transaction{summary.expenseTransactions !== 1 ? 's' : ''}
                </p>
              </div>
              <div className="text-rose-400/20 text-5xl">
                <FiArrowDownLeft size={44} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRANSACTIONS LIST */}
      <div className="space-y-3">
        {transactions.length > 0 ? (
          transactions.map((transaction) => {
            const isIncome = transaction.transactionType === "income";
            const transactionId = transaction._id;

            return (
              <div
                key={transactionId}
                className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-5 sm:flex-row sm:items-center sm:justify-between transition-all hover:border-white/20 shadow-lg"
              >
                <div className="flex items-center gap-4">
                  <div className="relative h-12 w-12 shrink-0">
                    {transaction.attachment ? (
                      <img
                        src={transaction.attachment}
                        alt="receipt"
                        className="h-full w-full cursor-zoom-in rounded-xl object-cover ring-1 ring-white/10 hover:scale-105 transition-transform"
                        onClick={() => setSelectedImg(transaction.attachment!)}
                      />
                    ) : (
                      <div
                        className={`flex h-full w-full flex-col items-center justify-center rounded-xl border border-dashed ${
                          isIncome
                            ? "border-[#BDFE00]/20 bg-[#BDFE00]/5 text-[#BDFE00]/40"
                            : "border-rose-500/20 bg-rose-500/5 text-rose-400/40"
                        }`}
                      >
                        <span className="text-[7px] font-mono font-bold uppercase tracking-wider">
                          No Image
                        </span>
                      </div>
                    )}
                    <div
                      className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0B0F17] ${
                        isIncome ? "bg-[#BDFE00] text-black" : "bg-rose-500 text-white"
                      } text-[10px] font-bold`}
                    >
                      {isIncome ? <FiArrowUpRight /> : <FiArrowDownLeft />}
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      {transaction.method}
                    </span>
                    <h3 className="font-bold text-white text-base">
                      {transaction.category}
                    </h3>
                    {transaction.note && (
                      <p className="max-w-xs truncate text-xs italic text-slate-400 sm:max-w-sm mt-0.5">
                        &quot;{transaction.note}&quot;
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 sm:justify-end sm:pt-0 sm:gap-6 border-t border-white/5 sm:border-none">
                  <div className="text-left sm:text-right font-mono">
                    <p className={`text-lg font-bold ${isIncome ? "text-[#BDFE00]" : "text-rose-400"}`}>
                      {isIncome ? "+" : "-"} ৳{transaction.amount.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-400">
                      {transaction.date} • {transaction.time}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleEdit(transaction)}
                      className="rounded-xl p-2 bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="Edit Transaction"
                    >
                      <FiEdit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(transactionId)}
                      className="rounded-xl p-2 bg-white/5 border border-white/10 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Delete Transaction"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/20 p-12 text-center text-slate-400">
            <p className="text-base font-bold text-white">No transactions found</p>
            <p className="text-xs text-slate-400 mt-1">Try adjusting filters or recording a transaction</p>
          </div>
        )}

        {/* LOAD MORE BUTTON */}
        {hasMore && transactions.length > 0 && (
          <div className="flex justify-center pt-4">
            <button
              onClick={loadMore}
              disabled={isLoadingMore}
              className="px-6 py-3 rounded-xl font-semibold border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoadingMore ? "Loading..." : "Load More Activity"}
            </button>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingTransactionId && selectedTransaction && (
        <EditTransactionModal
          transactionId={editingTransactionId}
          initialTransaction={selectedTransaction || null}
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingTransactionId(null);
            setSelectedTransaction(null);
          }}
          onSuccess={() => {
            setIsEditModalOpen(false);
            setEditingTransactionId(null);
            setSelectedTransaction(null);
            setPage(1);
            onRefresh();
            fetchTransactions(type, month, year, 1, debouncedSearch, categoryFilter, methodFilter);
          }}
        />
      )}
    </div>
  );
};

export default TransactionHistory;