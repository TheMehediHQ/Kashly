"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LuLayoutDashboard,
  LuUser,
  LuChevronRight,
  LuArchive,
  LuMenu,
  LuX,
  LuTarget,
} from "react-icons/lu";
import { IoWallet } from "react-icons/io5";
import { FiUser } from "react-icons/fi";
import { LucideHome } from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";

const Sidebar = () => {
  const pathname = usePathname();
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Menu Items
  const menuItems = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: <LuLayoutDashboard size={20} />,
    },
    {
      name: "My Profile",
      href: "/dashboard/my-profile",
      icon: <LuUser size={20} />,
    },
    {
      name: "Wallet",
      href: "/dashboard/wallet",
      icon: <IoWallet size={20} />,
    },
    {
      name: "Budgets",
      href: "/dashboard/budgets",
      icon: <LuArchive size={20} />,
    },
    {
      name: "Income",
      href: "/dashboard/income",
      icon: <LuTarget size={20} />,
    },
    {
      name: "User Management",
      href: "/dashboard/user-management",
      icon: <IoWallet size={20} />,
      adminOnly: true,
    },
  ];

  // Filter based on role
  const filteredMenuItems = menuItems.filter(
    (item) => !item.adminOnly || user?.role === "admin"
  );

  return (
    <div className="hidden md:block">
      {/* Mobile Menu Toggle Button */}
      <button
        onClick={() => setIsMobileMenuOpen(true)}
        className="fixed top-4 left-4 z-40 md:hidden p-2.5 bg-[#FFFFFF] text-[#0F172A] border border-[#E2E8F0] shadow-lg hover:bg-[#ECFDF5] transition-colors cursor-pointer"
      >
        <LuMenu size={20} />
      </button>

      {/* Mobile Backdrop Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Container */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col justify-between border-r border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xl transition-transform duration-300 md:translate-x-0 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Close Button for Mobile */}
        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className="absolute top-4 right-4 p-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#ECFDF5] md:hidden transition-colors cursor-pointer"
        >
          <LuX size={20} />
        </button>

        <div>
          {/* Brand Logo */}
          <Link
            href="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="mb-10 flex items-center gap-3 px-2 group"
          >
            <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden shrink-0">
              <Image
                src="/kashly.svg"
                alt="Kashly Logo"
                width={36}
                height={36}
                className="object-contain"
                priority
              />
            </div>
          
            <span className="text-xl font-bold tracking-tight text-[#0F172A]">
              <span className="text-[#059669]">Kashly</span>
            </span>
          </Link>

          {/* Navigation Links */}
          <nav>
            <ul className="space-y-1.5">
              {filteredMenuItems.map((item, index) => {
                const isActive = pathname === item.href;

                return (
                  <motion.li
                    key={item.name}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`group relative flex items-center justify-between px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                        isActive
                          ? "bg-[#059669] text-black shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                          : "text-[#64748B] hover:bg-[#ECFDF5] hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`transition-colors ${
                            isActive
                              ? "text-black"
                              : "text-[#64748B] group-hover:text-[#059669]"
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span>{item.name}</span>
                      </div>

                      {/* Active Indicator Arrow */}
                      {isActive && (
                        <motion.div layoutId="activeArrow">
                          <LuChevronRight size={16} className="text-black" />
                        </motion.div>
                      )}
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Footer & User Profile Info */}
        <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
          {/* Return Home Link */}
          <div>
            <Link
              href="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#64748B] hover:bg-[#ECFDF5] hover:text-[#0F172A] transition-colors"
            >
              <LucideHome size={18} className="text-[#059669]" />
              <span>Return to Home</span>
            </Link>
          </div>

          {/* User Profile Summary */}
          <div className="flex items-center gap-3 p-3 bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="h-9 w-9 rounded-full bg-[#ECFDF5] border border-[#059669]/30 flex items-center justify-center text-[#059669] shrink-0">
              <FiUser className="text-base" />
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-sm font-semibold text-zinc-100">
                {user?.fullName || user?.email || "User"}
              </p>
              <p className="truncate text-xs font-mono text-[#64748B]">
                Credits: <span className="text-[#059669]">{user?.credits ?? 0}</span> left
              </p>
            </div>
          </div>

          {/* Copyright Tag */}
          <p className="text-center text-[10px] font-mono uppercase tracking-widest text-[#64748B] pt-1">
            © {new Date().getFullYear()} Kashly 
          </p>
        </div>
      </aside>
    </div>
  );
};

export default Sidebar;