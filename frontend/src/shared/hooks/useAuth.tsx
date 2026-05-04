"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { getAccessToken, login as apiLogin, logout as apiLogout, getCurrentUser, setAccessToken } from "../services/api";

interface User {
  id: number;
  email: string;
  username: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    const token = getAccessToken();
    if (token) {
      try {
        const userData = await getCurrentUser();
        setUser(userData as User);
      } catch {
        setAccessToken(null);
      }
    }
    setIsLoading(false);
  }

  async function handleLogin(username: string, password: string) {
    const data = await apiLogin(username, password);
    if (data.user) {
      setUser(data.user as User);
    }
  }

  async function handleLogout() {
    await apiLogout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login: handleLogin, logout: handleLogout }}>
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