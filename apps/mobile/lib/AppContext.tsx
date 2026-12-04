import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "@clerk/clerk-expo";
import { api, syncAuthState } from "./api";

export interface AppUser {
  id: string;
  clerkId?: string;
  fullName: string;
  email: string;
  role: string;
  credits: number;
  photoURL?: string;
  isTransactionAllowed?: boolean;
  createdAt?: string;
}

interface AppContextValue {
  user: AppUser | null;
  setUser: React.Dispatch<React.SetStateAction<AppUser | null>>;
  loadingUser: boolean;
  refreshKey: number;
  triggerRefresh: () => void;
  fetchMe: () => Promise<void>;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  setUser: () => {},
  loadingUser: true,
  refreshKey: 0,
  triggerRefresh: () => {},
  fetchMe: async () => {},
});

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const [user, setUser] = useState<AppUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Sync synchronously during render so child useEffects never fire before token getter is ready
  syncAuthState(isLoaded, getToken);

  const fetchMe = useCallback(async () => {
    if (!isSignedIn) {
      setUser(null);
      setLoadingUser(false);
      return;
    }
    try {
      const token = await getToken();
      const res = await api.get("/api/me", {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setUser(res.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, [isSignedIn, getToken]);

  useEffect(() => {
    if (!isLoaded) return;
    fetchMe();
  }, [isLoaded, fetchMe]);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        loadingUser,
        refreshKey,
        triggerRefresh,
        fetchMe,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
