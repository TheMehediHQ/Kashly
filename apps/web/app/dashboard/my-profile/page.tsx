"use client";

import { useAuth } from "@/app/context/AuthContext";
import React, { useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import {
  LuMail,
  LuStar,
  LuCreditCard,
  LuShield,
  LuCalendar,
  LuCheck,
  LuSettings,
  LuUser,
  LuZap,
  LuTrash2,
  LuTriangleAlert,
} from "react-icons/lu";
import { UserButton, useClerk } from "@clerk/nextjs";

const MyProfile = () => {
  const { user, setUser, loading } = useAuth();
  const { signOut } = useClerk();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    const result = await Swal.fire({
      title: "Delete Account Permanently?",
      html: `<p style="font-size:13px;color:#94a3b8;margin-bottom:10px;">This will permanently erase your profile, transactions, budgets, income goals, and notifications. Type <strong style="color:#f43f5e;">DELETE</strong> to confirm.</p>`,
      input: "text",
      inputPlaceholder: "Type DELETE",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#334155",
      background: "#0B0F17",
      color: "#ffffff",
      confirmButtonText: "Delete My Account",
      preConfirm: (value) => {
        if (value !== "DELETE") {
          Swal.showValidationMessage('Please type "DELETE" in all caps to confirm.');
          return false;
        }
        return value;
      },
    });

    if (!result.isConfirmed) return;

    try {
      setIsDeleting(true);
      const res = await axios.delete("/api/account", {
        data: { confirmation: "DELETE" },
        withCredentials: true,
      });

      if (res.data?.success) {
        toast.success("Your account has been permanently deleted.");
        setUser(null);
        await signOut({ redirectUrl: "/" });
      }
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? err.response.data.message
          : "Failed to delete account";
      toast.error(msg);
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full min-h-screen p-3 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#BDFE00]/10 border border-[#BDFE00]/20 text-xs font-mono tracking-wide text-[#BDFE00] mb-2.5">
            <span className="w-2 h-2 rounded-full bg-[#BDFE00] animate-pulse" />
            ACCOUNT SETTINGS
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
            My Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            View your account info and manage identity settings.
          </p>
        </div>
      </div>

      {/* Profile Identity Card */}
      <div className="rounded-2xl bg-slate-900/40 border border-white/10 backdrop-blur-xl overflow-hidden">
        <div className="h-20 bg-gradient-to-br from-[#BDFE00]/8 via-transparent to-[#1FBFD8]/8 " />
        <div className="px-5 sm:px-8 -mt-10 pb-6">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className=" overflow-hidden  shadow-xl">
              {loading ? (
                <div className="w-20 h-20 rounded-full bg-white/10 animate-pulse" />
              ) : (
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: "h-full w-full rounded-none",
                    },
                  }}
                />
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              {loading ? (
                <div className="space-y-2">
                  <div className="h-8 w-48 rounded-xl bg-white/10 animate-pulse" />
                  <div className="h-4 w-64 rounded bg-white/5 animate-pulse" />
                  <div className="flex gap-2 mt-2">
                    <div className="h-5 w-16 rounded-md bg-white/5 animate-pulse" />
                    <div className="h-5 w-16 rounded-md bg-white/5 animate-pulse" />
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight truncate">
                    {user?.fullName}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono truncate">
                    {user?.email}
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap mt-2">
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#BDFE00]/10 border border-[#BDFE00]/20 text-[#BDFE00] text-[9px] font-mono font-bold uppercase tracking-wider">
                      <LuCheck size={9} /> Verified
                    </span>
                    {user?.role === "admin" && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1FBFD8]/10 border border-[#1FBFD8]/20 text-[#1FBFD8] text-[9px] font-mono font-bold uppercase tracking-wider">
                        <LuStar size={9} /> Admin
                      </span>
                    )}
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-mono font-bold uppercase tracking-wider">
                      Active
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <>
            {/* Credits Skeleton */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-16 rounded bg-white/10 animate-pulse" />
                <div className="w-8 h-8 rounded-lg bg-[#1FBFD8]/10 animate-pulse" />
              </div>
              <div className="h-8 w-20 rounded bg-white/10 animate-pulse" />
              <div className="h-2 w-24 rounded bg-white/5 animate-pulse mt-2" />
            </div>

            {/* Role Skeleton */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-12 rounded bg-white/10 animate-pulse" />
                <div className="w-8 h-8 rounded-lg bg-[#BDFE00]/10 animate-pulse" />
              </div>
              <div className="h-8 w-16 rounded bg-white/10 animate-pulse" />
              <div className="h-2 w-20 rounded bg-white/5 animate-pulse mt-2" />
            </div>

            {/* Transaction Status Skeleton */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-24 rounded bg-white/10 animate-pulse" />
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 animate-pulse" />
              </div>
              <div className="h-8 w-20 rounded bg-white/10 animate-pulse" />
              <div className="h-2 w-28 rounded bg-white/5 animate-pulse mt-2" />
            </div>

            {/* Member Since Skeleton */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="h-3 w-24 rounded bg-white/10 animate-pulse" />
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 animate-pulse" />
              </div>
              <div className="h-8 w-24 rounded bg-white/10 animate-pulse" />
              <div className="h-2 w-28 rounded bg-white/5 animate-pulse mt-2" />
            </div>
          </>
        ) : (
          <>
            {/* Credits */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Credits
                </span>
                <div className="w-8 h-8 rounded-lg bg-[#1FBFD8]/10 flex items-center justify-center text-[#1FBFD8]">
                  <LuCreditCard size={16} />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-[#1FBFD8] tracking-tight">
                {user?.credits ?? 0}
              </p>
              <p className="text-[10px] font-mono text-slate-500 mt-1">
                {user?.credits < 50 ? "Running low" : "1 credit per txn"}
              </p>
            </div>

            {/* Role */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Role
                </span>
                <div className="w-8 h-8 rounded-lg bg-[#BDFE00]/10 flex items-center justify-center text-[#BDFE00]">
                  <LuShield size={16} />
                </div>
              </div>
              <p className={`text-2xl sm:text-3xl font-black tracking-tight ${
                user?.role === "admin" ? "text-[#BDFE00]" : "text-slate-400"
              }`}>
                {user?.role?.toUpperCase() || "USER"}
              </p>
              <p className="text-[10px] font-mono text-slate-500 mt-1">
                {user?.role === "admin" ? "Full access" : "Standard access"}
              </p>
            </div>

            {/* Transaction Status */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Transactions
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <LuZap size={16} />
                </div>
              </div>
              <p className={`text-2xl sm:text-3xl font-black tracking-tight ${
                user?.isTransactionAllowed ? "text-emerald-400" : "text-rose-400"
              }`}>
                {user?.isTransactionAllowed ? "ACTIVE" : "LOCKED"}
              </p>
              <p className="text-[10px] font-mono text-slate-500 mt-1">
                {user?.isTransactionAllowed ? "Can add transactions" : "Blocked by admin"}
              </p>
            </div>

            {/* Member Since */}
            <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                  Member Since
                </span>
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
                  <LuCalendar size={16} />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })
                  : "—"}
              </p>
              <p className="text-[10px] font-mono text-slate-500 mt-1">
                Account creation date
              </p>
            </div>
          </>
        )}
      </div>

      {/* Account Details */}
      <div className="rounded-2xl bg-slate-900/40 border border-white/10 backdrop-blur-xl overflow-hidden">
        <div className="flex items-center gap-2 p-5 border-b border-white/10">
          <LuSettings size={16} className="text-[#BDFE00]" />
          <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
            Account Details
          </h2>
        </div>

        <div className="divide-y divide-white/5">
          {/* Full Name */}
          <div className="flex items-center justify-between p-5 hover:bg-white/[0.02] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#BDFE00]/10 flex items-center justify-center text-[#BDFE00]">
                <LuUser size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Full Name</p>
                <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Managed via Clerk</p>
              </div>
            </div>
            <span className="text-sm text-slate-300 font-medium">
              {user?.fullName || "—"}
            </span>
          </div>

          {/* Email */}
          <div className="flex items-center justify-between p-5 hover:bg-white/[0.02] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#1FBFD8]/10 flex items-center justify-center text-[#1FBFD8]">
                <LuMail size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Email Address</p>
                <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Managed via Clerk</p>
              </div>
            </div>
           <span className="text-sm text-slate-300 font-mono break-all line-clamp-2">
  {user?.email || "—"}
</span>
          </div>

          {/* Security */}
          <div className="flex items-center justify-between p-5 hover:bg-white/[0.02] transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                <LuShield size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Security</p>
                <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Password, 2FA, Sessions</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-md font-bold uppercase">
                Secured
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Danger Zone: Account Deletion (Google Play Store Requirement) */}
      <div className="rounded-2xl bg-rose-950/20 border border-rose-500/20 backdrop-blur-xl overflow-hidden">
        <div className="flex items-center gap-2 p-5 border-b border-rose-500/20">
          <LuTriangleAlert size={16} className="text-rose-400" />
          <h2 className="text-sm font-bold text-rose-300 uppercase tracking-wider font-mono">
            Danger Zone
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-white">Delete Account &amp; Data</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Permanently delete your Kashly account, transactions, budgets, income goals, and notifications. This action cannot be undone.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDeleteAccount}
            disabled={isDeleting || loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500 hover:text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            <LuTrash2 size={14} />
            <span>{isDeleting ? "Deleting..." : "Delete Account"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
