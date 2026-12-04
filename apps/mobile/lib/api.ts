import axios from "axios";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://192.168.0.100:5000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

let latestGetToken: (() => Promise<string | null>) | null = null;
let clerkLoaded = false;
let resolveClerkReady: (() => void) | null = null;
const clerkReadyPromise = new Promise<void>((resolve) => {
  resolveClerkReady = resolve;
});

export function syncAuthState(
  isLoaded: boolean,
  getToken: () => Promise<string | null>
) {
  latestGetToken = getToken;
  if (isLoaded && !clerkLoaded) {
    clerkLoaded = true;
    resolveClerkReady?.();
  }
}

api.interceptors.request.use(async (config) => {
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
        // skip if token unavailable
      }
    }
  }
  return config;
});

export function attachAuthToken(getToken: () => Promise<string | null>) {
  latestGetToken = getToken;
  return () => {};
}
