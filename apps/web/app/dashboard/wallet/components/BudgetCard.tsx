"use client";

import React from "react";
import { FiEdit2, FiTrash2 } from "react-icons/fi";

interface BudgetCardProps {
  id: string;
  category: string;
  limit: number;
  spent: number;
  note?: string;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const BudgetCard: React.FC<BudgetCardProps> = ({
  id,
  category,
  limit,
  spent,
  note,
  onEdit,
  onDelete,
}) => {
  const percentage = Math.min((spent / limit) * 100, 100);
  const remaining = Math.max(limit - spent, 0);
  const isExceeded = spent > limit;

  // Determine progress bar fill color based on usage
  const getProgressColor = () => {
    if (percentage < 50) return "bg-[#10B981]";
    if (percentage < 80) return "bg-yellow-400";
    if (percentage < 100) return "bg-orange-400";
    return "bg-rose-500";
  };

  // Determine status text color
  const getTextColor = () => {
    if (percentage < 50) return "text-[#10B981]";
    if (percentage < 80) return "text-yellow-400";
    if (percentage < 100) return "text-orange-400";
    return "text-rose-400";
  };

  return (
    <div className="p-6 bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#E2E8F0] transition-all duration-300 shadow-[4px_4px_0px_#E2E8F0] group">
      {/* Header & Actions */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-dashed border-[#E2E8F0]">
        <h3 className="text-lg font-bold text-slate-900 tracking-wide">
          {category}
        </h3>
        <div className="flex gap-1.5">
          <button
            onClick={() => onEdit(id)}
            className="p-2 bg-[#F1F5F9] border border-[#E2E8F0] text-slate-500 hover:text-slate-900 hover:border-[#E2E8F0] transition-colors cursor-pointer"
            title="Edit budget"
          >
            <FiEdit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(id)}
            className="p-2 bg-[#F1F5F9] border border-[#E2E8F0] text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 transition-colors cursor-pointer"
            title="Delete budget"
          >
            <FiTrash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Amount Display */}
      <div className="grid grid-cols-2 gap-4 mb-4 p-3.5 bg-[#F1F5F9] border border-dashed border-[#E2E8F0]">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-1">
            Spent
          </p>
          <p className="text-xl font-extrabold text-slate-900 font-mono">
            ৳{spent.toLocaleString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-1">
            Budget
          </p>
          <p className="text-xl font-extrabold text-slate-900 font-mono">
            ৳{limit.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Optional Note */}
      {note && (
        <p className="mb-4 text-xs italic text-slate-500 bg-[#F1F5F9] p-2.5 border border-dashed border-[#E2E8F0]">
          "{note}"
        </p>
      )}

      {/* Progress Bar Container */}
      <div className="mb-3">
        <div className="w-full h-2.5 bg-[#F8FAFC] overflow-hidden p-0.5 border border-[#E2E8F0]">
          <div
            className={`h-full ${getProgressColor()} transition-all duration-500`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Usage Status Summary */}
      <div className="flex items-center justify-between text-xs font-mono font-semibold pt-1">
        <span className={getTextColor()}>
          {percentage.toFixed(0)}% Used
        </span>
        <span
          className={
            isExceeded
              ? "text-rose-400"
              : "text-slate-700"
          }
        >
          {isExceeded ? (
            <>Exceeded by ৳{(spent - limit).toLocaleString()}</>
          ) : (
            <>৳{remaining.toLocaleString()} left</>
          )}
        </span>
      </div>
    </div>
  );
};

export default BudgetCard;