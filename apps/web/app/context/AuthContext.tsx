/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useAuth as useClerkAuth } from "@clerk/nextjs";
import axios from "axios";

const AuthContext = createContext<any>(null);

// Module-level coordination so child useEffects never fire /api/* requests
// before Clerk is loaded and the Authorization header can be attached.
let latestGetToken: (() => Promise<string | null>) | null = null;
let clerkLoaded = false;
let resolveClerkReady: (() => void) | null = null;
let clerkReadyPromise: Promise<void> = new Promise((resolve) => {
  resolveClerkReady = resolve;
});
let interceptorRegistered = false;

function ensureAuthInterceptor() {
  if (interceptorRegistered || typeof window === "undefined") return;
  interceptorRegistered = true;

  axios.interceptors.request.use(async (config) => {
    if (!config.headers.Authorization) {
      if (!clerkLoaded) {
        await clerkReadyPromise;
      }
      if (latestGetToken) {
        try {
          const token = await latestGetToken();
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch {
          // token fetch failed, skip
        }
      }
    }
    return config;
  });
}

ensureAuthInterceptor();

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const { isSignedIn, isLoaded, getToken } = useClerkAuth();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Keep module-level getter in sync before any child useEffect runs
  latestGetToken = getToken;
  if (isLoaded && !clerkLoaded) {
    clerkLoaded = true;
    resolveClerkReady?.();
  }

  useEffect(() => {
    if (!isLoaded) return;

    const fetchUser = async () => {
      if (!isSignedIn) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const token = await getToken();
        const res = await axios.get(`/api/me`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        setUser(res.data.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [isSignedIn, isLoaded, getToken]);

  return (
    <AuthContext.Provider value={{ user, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  return context || { user: null, setUser: () => {}, loading: false };
};
