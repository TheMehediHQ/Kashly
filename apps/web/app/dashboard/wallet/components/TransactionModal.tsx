"use client";

import axios from "axios";
import React, { useState, useRef, ChangeEvent } from "react";
import { format } from "date-fns";
import { useForm, SubmitHandler } from "react-hook-form";
import {
  FiPlusCircle,
  FiMinusCircle,
  FiX,
  FiCalendar,
  FiUploadCloud,
  FiClock,
  FiTag,
  FiCreditCard,
  FiEdit3,
  FiTrash2,
  FiChevronDown,
} from "react-icons/fi";
import toast from "react-hot-toast";
import { useAuth } from "@/app/context/AuthContext";
import NoCreditsModal from "./NoCreditsModal";
import { createPortal } from "react-dom";
import { useModalA11y } from "./useModalA11y";

interface FormValues {
  amount: number;
  category: string;
  method: string;
  date: string;
  time: string;
  note: string;
  attachment?: string;
}

interface TransactionModalProps {
  type: "income" | "expense";
  onSuccess: () => void;
}

const TransactionModal: React.FC<TransactionModalProps> = ({
  type,
  onSuccess,
}) => {
  const { user, setUser } = useAuth();
  const [open, setOpen] = useState<boolean>(false);
  const [showNoCreditsModal, setShowNoCreditsModal] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string>("");
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const noCredits = user?.credits < 1;

  // Configuration based on type
  const isIncome = type === "income";
  const label = isIncome ? "Income" : "Expense";

  const categories = isIncome
    ? [
        "Salary",
        "Business Income",
        "Freelancing",
        "Tuition",
        "Commission",
        "Bonus",
        "Rental Income",
        "Agriculture/Farming",
        "Family Support",
        "Other Income",
      ]
    : [
        // Housing & Bills
        "House Rent",
        "Utilities",
        "Mobile & Internet",

        // Financial Obligations
        "Loan/EMI",
        "Subscriptions",

        // Food & Daily Essentials
        "Groceries",
        "Dining",
        "Tea",

        // Transportation
        "Transport",

        // Health & Personal
        "Healthcare",
        "Personal Care",
        "Cosmetics",
        "Haircut",
        "Beard Care",

        // Education & Family
        "Education",
        "Family Support",

        // Lifestyle & Shopping
        "Clothing",
        "Shoes",
        "Shopping",
        "Gadgets",
        "Gifts",
        "Entertainment",
        "Travel",

        // Religious & Giving
        "Religious/Charity",
        "Donation (3% Income)",
        "Quantum Programme",
        "Etiman",
        "Qurbani (5% Income)",

        // Savings & Investments
        "Savings (10% Income)",
        "Emergency Fund",
        "Investment",

        // Other
        "Miscellaneous",
      ];

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      amount: undefined,
      category: categories[0],
      method: "Cash",
      date: new Date().toISOString().split("T")[0],
      time: new Date()
        .toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
        .toUpperCase(),
      note: "",
    },
  });

  const handleClose = (): void => {
    setOpen(false);
    reset();
    setPreview(null);
    setError("");
  };

  const { dialogRef } = useModalA11y({ isOpen: open, onClose: handleClose });

  const handleImageChange = async (
    e: ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;

    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

    if (!preset || !cloudName) {
      setError("Environment variables are missing.");
      return;
    }

    setIsUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", preset);

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: formData },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error.message);
        return;
      }
      setValue("attachment", data.secure_url);
      setPreview(data.secure_url);
    } catch {
      setError("Connection error");
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit: SubmitHandler<FormValues> = async (formData) => {
    const transactionData = {
      ...formData,
      transactionType: type,
      time: format(new Date(`1970-01-01T${formData.time}`), "hh:mm a"),
    };

    try {
      const res = await axios.post(`/api/transactions`, transactionData, {
        withCredentials: true,
      });

      if (res.data.success) {
        handleClose();
        toast.success(`${label} added successfully`);
        if (user) {
          setUser({ ...user, credits: (user.credits ?? 1) - 1 });
        }
        onSuccess();
      }
    } catch (error: unknown) {
      const errMsg =
        axios.isAxiosError(error) && error.response?.data?.message
          ? error.response.data.message
          : `Failed to add ${type}`;
      toast.error(errMsg);
    }
  };

  return (
    <>
      {/* Compact SaaS Pill Trigger Button */}
      <button
        type="button"
        onClick={() => {
          if (noCredits) {
            setShowNoCreditsModal(true);
            return;
          }
          setOpen(true);
        }}
        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 border font-mono text-xs font-semibold tracking-wider transition-all duration-200 cursor-pointer active:scale-95 shadow-md ${
          noCredits ? "opacity-40 cursor-not-allowed" : ""
        } ${
          isIncome
            ? "border-[#059669]/30 bg-[#ECFDF5] hover:bg-[#059669]/20 text-[#059669] hover:shadow-[0_0_15px_rgba(16,185,129,0.15)]"
            : "border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:shadow-[0_0_15px_rgba(244,63,94,0.15)]"
        }`}
      >
        {isIncome ? (
          <FiPlusCircle className="w-4 h-4 text-[#059669]" />
        ) : (
          <FiMinusCircle className="w-4 h-4 text-rose-400" />
        )}
        <span>ADD {label.toUpperCase()}</span>
      </button>

      {/* No Credits Modal */}
      <NoCreditsModal
        isOpen={showNoCreditsModal}
        onClose={() => setShowNoCreditsModal(false)}
      />

      {open &&
        createPortal(
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
              onClick={handleClose}
            />

            {/* Modal Container */}
            <div className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center p-3 sm:p-4 pointer-events-none overflow-y-auto">
              <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="transaction-modal-title"
                tabIndex={-1}
                className="pointer-events-auto relative w-full max-w-md bg-[#FFFFFF]/95 border border-[#E2E8F0] backdrop-blur-xl shadow-2xl overflow-hidden max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="overflow-y-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] p-5 sm:p-7">
                  {/* Close Button */}
                  <button
                    type="button"
                    onClick={handleClose}
                    className="absolute right-4 top-4 p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#ECFDF5] transition-colors cursor-pointer z-10"
                  >
                    <FiX size={20} />
                  </button>

                  {/* Header Badge */}
                  <div className="mb-6 text-center">
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 text-xs font-mono tracking-wide mb-2 ${
                        isIncome
                          ? "bg-[#ECFDF5] border border-[#059669]/20 text-[#059669]"
                          : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full animate-pulse ${
                          isIncome ? "bg-[#059669]" : "bg-rose-500"
                        }`}
                      />
                      NEW {label.toUpperCase()}
                    </div>
                    <h3
                      id="transaction-modal-title"
                      className="text-xl font-bold text-[#0F172A]"
                    >
                      Add {label}
                    </h3>
                  </div>

                  <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
                    {/* Image Attachment Upload Section */}
                    <div className="flex flex-col items-center justify-center">
                      {!preview ? (
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className={`group relative flex h-24 w-24 sm:h-28 sm:w-28 cursor-pointer flex-col items-center justify-center border-2 border-dashed transition-all ${
                            error
                              ? "border-rose-500 bg-rose-500/10"
                              : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#059669]/50 hover:bg-[#ECFDF5]"
                          }`}
                        >
                          <FiUploadCloud
                            size={26}
                            className={`text-[#64748B] group-hover:text-[#059669] transition-colors ${
                              isUploading ? "animate-spin text-[#059669]" : ""
                            }`}
                          />
                          <span className="mt-2 text-[10px] font-mono uppercase tracking-widest text-[#64748B] group-hover:text-zinc-200">
                            Receipt
                          </span>
                          <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageChange}
                          />
                        </div>
                      ) : (
                        <div className="relative h-24 w-24 sm:h-28 sm:w-28 group">
                          <img
                            src={preview}
                            alt="Preview"
                            className="h-full w-full object-cover border border-[#E2E8F0]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setPreview(null);
                              setValue("attachment", "");
                            }}
                            className="absolute inset-0 flex items-center justify-center bg-black/60 text-[#0F172A] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <FiTrash2 size={22} className="text-rose-400" />
                          </button>
                        </div>
                      )}
                      {error && (
                        <p className="mt-2 text-[10px] font-mono text-rose-400">
                          {error}
                        </p>
                      )}
                    </div>

                    {/* Amount Display */}
                    <div
                      className={` p-4 border transition-all bg-[#FFFFFF] shadow-[4px_4px_0px_#E2E8F0] ${
                        errors.amount
                          ? "border-rose-500/80"
                          : "border-[#E2E8F0] focus-within:border-[#059669]/60"
                      }`}
                    >
                      <p className="text-[10px] font-mono uppercase tracking-widest text-[#64748B] mb-1">
                        Total {label} Amount
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-3xl font-bold text-[#059669] font-mono">
                          ৳
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          onKeyDown={(e) =>
                            ["e", "E", "+", "-"].includes(e.key) &&
                            e.preventDefault()
                          }
                          {...register("amount", {
                            required: "Amount is required",
                            valueAsNumber: true,
                            min: {
                              value: 0.01,
                              message: "Amount must be greater than 0",
                            },
                          })}
                          placeholder="0.00"
                          className="w-full bg-transparent text-3xl font-mono font-bold text-[#0F172A] outline-none placeholder:text-zinc-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          autoFocus
                        />
                      </div>
                      {errors.amount && (
                        <p className="mt-2 text-[10px] font-mono text-rose-400">
                          {errors.amount.message}
                        </p>
                      )}
                    </div>

                    {/* Grid for Category & Method */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Category Dropdown */}
                      <div className="relative group">
                        <FiTag className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] z-10" />
                        <select
                          {...register("category", { required: true })}
                          className="w-full appearance-none bg-[#F8FAFC] border border-[#E2E8F0] pl-10 pr-8 py-3 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#059669]/60 transition-colors cursor-pointer"
                        >
                          {categories.map((cat) => (
                            <option
                              key={cat}
                              value={cat}
                              className="bg-[#FFFFFF] text-[#0F172A]"
                            >
                              {cat}
                            </option>
                          ))}
                        </select>
                        <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                      </div>

                      {/* Method Dropdown */}
                      <div className="relative group">
                        <FiCreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] z-10" />
                        <select
                          {...register("method", { required: true })}
                          className="w-full appearance-none bg-[#F8FAFC] border border-[#E2E8F0] pl-10 pr-8 py-3 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#059669]/60 transition-colors cursor-pointer"
                        >
                          <option
                            value="Cash"
                            className="bg-[#FFFFFF] text-[#0F172A]"
                          >
                            Cash
                          </option>
                          <option
                            value="bKash"
                            className="bg-[#FFFFFF] text-[#0F172A]"
                          >
                            bKash
                          </option>
                          <option
                            value="Nagad"
                            className="bg-[#FFFFFF] text-[#0F172A]"
                          >
                            Nagad
                          </option>
                          <option
                            value="Rocket"
                            className="bg-[#FFFFFF] text-[#0F172A]"
                          >
                            Rocket
                          </option>
                          <option
                            value="Bank"
                            className="bg-[#FFFFFF] text-[#0F172A]"
                          >
                            Bank Transfer
                          </option>
                          <option
                            value="Card"
                            className="bg-[#FFFFFF] text-[#0F172A]"
                          >
                            Card
                          </option>
                          <option
                            value="Other"
                            className="bg-[#FFFFFF] text-[#0F172A]"
                          >
                            Other
                          </option>
                        </select>
                        <FiChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                      </div>
                    </div>

                    {/* Grid for Date & Time */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <FiCalendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                        <input
                          type="date"
                          {...register("date", { required: true })}
                          className="w-full bg-[#F8FAFC] border border-[#E2E8F0] pl-10 pr-3 py-3 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#059669]/60 transition-colors"
                        />
                      </div>
                      <div className="relative">
                        <FiClock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                        <input
                          type="time"
                          {...register("time", { required: true })}
                          className="w-full bg-[#F8FAFC] border border-[#E2E8F0] pl-10 pr-3 py-3 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#059669]/60 transition-colors"
                        />
                      </div>
                    </div>

                    {/* Reference Note */}
                    <div className="relative">
                      <FiEdit3 className="absolute left-3.5 top-3.5 text-[#64748B]" />
                      <textarea
                        placeholder="Add reference note..."
                        rows={2}
                        {...register("note")}
                        className="w-full bg-[#F8FAFC] border border-[#E2E8F0] pl-10 pr-4 py-3 text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#059669]/60 transition-colors resize-none placeholder:text-[#64748B]"
                      />
                    </div>

                    {/* Footer Actions */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleClose}
                        className="py-3 text-xs font-mono font-semibold border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:bg-[#ECFDF5] hover:text-[#0F172A] transition-colors cursor-pointer uppercase tracking-wider"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isUploading}
                        className={`py-3 text-xs font-mono font-bold transition-all cursor-pointer uppercase tracking-wider disabled:opacity-50 ${
                          isIncome
                            ? "bg-[#059669] text-black hover:bg-[#047857] hover:shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                            : "bg-rose-500 text-white hover:bg-rose-600 hover:shadow-[0_0_20px_rgba(244,63,94,0.3)]"
                        }`}
                      >
                        {isUploading ? "Uploading..." : `Save ${label}`}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
};

export default TransactionModal;
