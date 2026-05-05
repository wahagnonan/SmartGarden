"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { getAccessToken, login as apiLogin, logout as apiLogout, getCurrentUser, setAccessToken, refreshAccessToken } from "@/services/api";

interface User {
  id: number;
  email: string;
  username: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [initialCheckDone, setInitialCheckDone] = useState(false);

  const checkAuth = useCallback(async () => {
    try {
      const token = getAccessToken();
      
      if (token) {
        const userData = await getCurrentUser();
        setUser(userData as User);
      }
    } catch (error) {
      try {
        const refreshed = await refreshAccessToken();
        
        if (refreshed) {
          const userData = await getCurrentUser();
          setUser(userData as User);
        } else {
          setAccessToken(null);
        }
      } catch {
        setAccessToken(null);
      }
    } finally {
      setIsLoading(false);
      setInitialCheckDone(true);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = useCallback(async (username: string, password: string) => {
    await apiLogin(username, password);
    const userData = await getCurrentUser();
    setUser(userData as User);
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const userData = await getCurrentUser();
      setUser(userData as User);
    } catch {
      setUser(null);
    }
  }, []);

  const value = {
    user,
    isLoading: isLoading || !initialCheckDone,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser
  };

  return (
    <AuthContext.Provider value={value}>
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