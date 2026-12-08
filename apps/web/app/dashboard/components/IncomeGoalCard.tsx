"use client";

import React from "react";
import { FiEdit2, FiTrash2, FiTarget } from "react-icons/fi";
import Swal from "sweetalert2";

interface IncomeGoalCardProps {
  id: string;
  goalAmount: number;
  earned: number;
  note?: string;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const IncomeGoalCard: React.FC<IncomeGoalCardProps> = ({
  id,
  goalAmount,
  earned,
  note,
  onEdit,
  onDelete,
}) => {
  const percentage = Math.min((earned / goalAmount) * 100, 100);
  const remaining = Math.max(goalAmount - earned, 0);
  const isAchieved = earned >= goalAmount;

  const getProgressColor = () => {
    if (percentage >= 100) return "bg-[#059669]";
    if (percentage >= 80) return "bg-emerald-400";
    if (percentage >= 50) return "bg-yellow-400";
    return "bg-rose-400";
  };

  const getTextColor = () => {
    if (percentage >= 100) return "text-[#059669]";
    if (percentage >= 80) return "text-emerald-400";
    if (percentage >= 50) return "text-yellow-400";
    return "text-rose-400";
  };

  const handleDelete = async () => {
    const result = await Swal.fire({
      title: "Delete Income Goal?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#F8FAFC",
      confirmButtonText: "Yes, delete it",
      background: "#FFFFFF",
      color: "#fff",
    });

    if (result.isConfirmed) {
      onDelete(id);
    }
  };

  return (
    <div className="p-5 bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#E2E8F0] transition-all duration-300 shadow-[4px_4px_0px_#E2E8F0]">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-dashed border-[#E2E8F0]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#ECFDF5] border border-[#059669]/30 flex items-center justify-center text-[#059669]">
            <FiTarget size={16} />
          </div>
          <h3 className="text-sm font-bold text-[#0F172A] uppercase tracking-wider font-mono">
            Monthly Income Goal
          </h3>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={() => onEdit(id)}
            className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:border-[#E2E8F0] transition-colors cursor-pointer"
            title="Edit goal"
          >
            <FiEdit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 transition-colors cursor-pointer"
            title="Delete goal"
          >
            <FiTrash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 p-3.5 bg-[#F8FAFC] border border-dashed border-[#E2E8F0]">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] mb-1">
            Earned
          </p>
          <p className="text-lg font-extrabold text-emerald-400 font-mono">
            ৳{earned.toLocaleString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] mb-1">
            Goal
          </p>
          <p className="text-lg font-extrabold text-[#0F172A] font-mono">
            ৳{goalAmount.toLocaleString()}
          </p>
        </div>
      </div>

      {note && (
        <p className="mb-4 text-xs italic text-[#64748B] bg-[#F8FAFC] p-2.5 border border-dashed border-[#E2E8F0]">
          &ldquo;{note}&rdquo;
        </p>
      )}

      <div className="mb-3">
        <div className="w-full h-2.5 bg-[#FFFFFF] overflow-hidden p-0.5 border border-[#E2E8F0]">
          <div
            className={`h-full ${getProgressColor()} transition-all duration-500`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs font-mono font-semibold pt-1">
        <span className={getTextColor()}>
          {isAchieved ? "🎉 Goal Achieved!" : `${percentage.toFixed(0)}% Complete`}
        </span>
        <span className={isAchieved ? "text-[#059669]" : "text-[#64748B]"}>
          {isAchieved ? (
            <>Exceeded by ৳{(earned - goalAmount).toLocaleString()}</>
          ) : (
            <>৳{remaining.toLocaleString()} to go</>
          )}
        </span>
      </div>
    </div>
  );
};

export default IncomeGoalCard;
