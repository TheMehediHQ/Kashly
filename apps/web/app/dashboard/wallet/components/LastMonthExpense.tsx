import React from "react";

type LastMonthExpenseProps = {
  expense: number;
  count: number;
  loading?: boolean;
};

const LastMonthExpense = ({ expense, count, loading = false }: LastMonthExpenseProps) => {
  return (
    <div className="relative w-full p-6 sm:p-8 border border-[#E2E8F0] bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] transition-all">
      <div className="relative z-10 space-y-6">
        {/* Badge / Header */}
        <div className="flex items-center justify-between">
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
            Total Expense
          </p>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400">
            Outflow
          </span>
        </div>

        {loading ? (
          <div className="space-y-4">
            <div className="flex items-baseline gap-2">
              <div className="h-5 w-4 bg-[#F8FAFC] animate-pulse" />
              <div className="h-10 w-44 bg-[#F8FAFC] animate-pulse" />
              <div className="h-4 w-10 bg-[#F8FAFC] animate-pulse" />
            </div>
            <div className="h-4 w-28 bg-[#F8FAFC] animate-pulse" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-baseline gap-2 font-mono">
              <span className="text-xl font-bold text-rose-400">
                ৳
              </span>
              <h3 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] tracking-tight">
                {expense?.toLocaleString() || 0}
              </h3>
              <span className="text-xs font-semibold text-[#64748B]">
                BDT
              </span>
            </div>

            <p className="text-xs font-mono text-[#64748B]">
              {count?.toLocaleString() || 0} transaction{count !== 1 ? "s" : ""}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LastMonthExpense;