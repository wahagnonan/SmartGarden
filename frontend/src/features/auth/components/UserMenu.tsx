"use client";

import { useAuth } from "@/shared/hooks/useAuth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LogOut, Settings } from "lucide-react";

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
        className="btn btn-primary btn-sm"
      >
        <User className="w-4 h-4" />
        Connexion
      </Link>
    );
  }

  return (
    <div className="dropdown dropdown-end">
      <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar placeholder">
        <div className="avatar placeholder">
          <div className="bg-primary text-primary-content rounded-full w-8">
            <span className="text-sm">{user.username.charAt(0).toUpperCase()}</span>
          </div>
        </div>
      </div>
      <ul tabIndex={0} className="mt-3 z-50 menu menu-sm dropdown-content bg-base-100 rounded-box shadow-lg w-52 p-2">
        <li className="menu-title px-3 py-2">
          <span className="font-medium">{user.username}</span>
          <span className="text-xs text-base-content/60">{user.email}</span>
        </li>
        <li>
          <Link href="/dashboard/settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Paramètres
          </Link>
        </li>
        <li>
          <button onClick={handleLogout} className="flex items-center gap-2 text-error">
            <LogOut className="w-4 h-4" />
            Déconnexion
          </button>
        </li>
      </ul>
    </div>
  );
}