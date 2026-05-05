"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Thermometer,
  History,
  Settings,
  User,
} from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { useAuth } from "@/shared/hooks/useAuth";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Capteurs", href: "/dashboard/capteurs", icon: Thermometer },
  { name: "Historique", href: "/dashboard/historique", icon: History },
  { name: "Réglages", href: "/dashboard/reglages", icon: Settings },
  { name: "Profil", href: "/dashboard/profil", icon: User },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="flex h-full w-64 flex-col" style={{ backgroundColor: 'var(--sg-primary)' }}>
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 px-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
        <Logo width={40} height={40} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/10 text-white"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User info */}
      <div className="border-t px-4 py-4" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
        {isAuthenticated && user ? (
          <div className="flex items-center gap-3">
            <div
              className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center"
            >
              <User className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.username}</p>
              <p className="text-xs text-white/60 truncate">{user.email}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div
              className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center"
            >
              <User className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">Invité</p>
              <p className="text-xs text-white/60 truncate">Non connecté</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}