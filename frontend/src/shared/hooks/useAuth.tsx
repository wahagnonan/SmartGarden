"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  getAccessToken,
  getCurrentUser,
  login as apiLogin,
  logout as apiLogout,
  refreshAccessToken,
  register as apiRegister,
  setAccessToken,
} from "@/services/api";
import type { User } from "@/features/auth/types";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const tryRestore = getAccessToken()
      ? Promise.resolve(getAccessToken())
      : refreshAccessToken().then((ok) => (ok ? getAccessToken() : null));

    tryRestore.then((token) => {
      if (!token) { setIsLoading(false); return; }
      getCurrentUser()
        .then((data) => setUser(data as User))
        .catch(() => { setAccessToken(null); setUser(null); })
        .finally(() => setIsLoading(false));
    });
  }, []);

  async function handleLogin(username: string, password: string) {
    const data = await apiLogin(username, password);
    if (data.user) {
      setUser(data.user as User);
    }
  }

  async function handleRegister(email: string, username: string, password: string) {
    const data = await apiRegister(email, username, password);
    if (data.user) {
      setUser(data.user as User);
    }
  }

  async function handleLogout() {
    await apiLogout();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
