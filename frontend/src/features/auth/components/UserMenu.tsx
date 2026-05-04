"use client";

import { useAuth } from "@/shared/hooks/useAuth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
      >
        Connexion
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <span className="text-sm text-zinc-600">{user.username}</span>
      <button
        onClick={handleLogout}
        className="px-4 py-2 text-sm border border-zinc-300 rounded-md hover:bg-zinc-50"
      >
        Déconnexion
      </button>
    </div>
  );
}