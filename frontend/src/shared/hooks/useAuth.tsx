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
    const hasSession = localStorage.getItem("sg_session") === "true";
    if (!hasSession) {
      const id = setTimeout(() => setIsLoading(false));
      return () => clearTimeout(id);
    }
    const tryRestore = getAccessToken()
      ? Promise.resolve(getAccessToken())
      : refreshAccessToken().then((ok) => (ok ? getAccessToken() : null));

    tryRestore
      .then((token) => {
        if (!token) {
          localStorage.removeItem("sg_session");
          return;
        }
        return getCurrentUser().then((data) => setUser(data as User));
      })
      .catch(() => { setAccessToken(null); setUser(null); localStorage.removeItem("sg_session"); })
      .finally(() => setIsLoading(false));
  }, []);

  async function handleLogin(username: string, password: string) {
    const data = await apiLogin(username, password);
    if (!data.user) {
      throw new Error("Erreur lors de la connexion");
    }
    setUser(data.user as User);
    localStorage.setItem("sg_session", "true");
  }

  async function handleRegister(email: string, username: string, password: string) {
    const data = await apiRegister(email, username, password);
    if (!data.user) {
      throw new Error("Erreur lors de la création du compte");
    }
    setUser(data.user as User);
    localStorage.setItem("sg_session", "true");
  }

  async function handleLogout() {
    await apiLogout();
    setUser(null);
    localStorage.removeItem("sg_session");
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
