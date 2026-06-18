"use client";

import { useAuth } from "@/shared/hooks/useAuth";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";

export function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  if (!user) {
    return (
      <span
        role="button"
        tabIndex={0}
        onClick={() => router.push("/login")}
        onKeyDown={(e) => e.key === "Enter" && router.push("/login")}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
      >
        <User className="w-4 h-4" />
        Connexion
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Connecté en tant que</span>
      <span className="font-medium text-foreground">{user.username}</span>
      <button
        onClick={handleLogout}
        className="flex items-center gap-1 px-2 py-1 text-xs text-destructive hover:bg-destructive/10 rounded-md transition-colors"
      >
        <LogOut className="w-3 h-3" />
        Déconnexion
      </button>
    </div>
  );
}
