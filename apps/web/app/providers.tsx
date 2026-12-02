"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { AuthProvider } from "./context/AuthContext";
import { LayoutContent } from "./layout-content";
import { Toaster } from "react-hot-toast";
import { PwaRegister } from "./components/PwaRegister";

export function RootLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <AuthProvider>
        <PwaRegister />
        <Toaster position="top-right" />
        <LayoutContent>{children}</LayoutContent>
      </AuthProvider>
    </ClerkProvider>
  );
}
