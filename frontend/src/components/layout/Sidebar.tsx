"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutDashboard, Sliders, BellRing, BarChart3, Settings, Shield, Trees, Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/shared/hooks/useAuth";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const menuItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Serres", href: "/dashboard/serres", icon: Home },
  { label: "Cultures", href: "/dashboard/cultures", icon: Trees },
  { label: "Contrôle", href: "/dashboard/controles", icon: Sliders },
  { label: "Automatisation", href: "/dashboard/automatisation", icon: Activity },
  { label: "Alertes", href: "/dashboard/alertes", icon: BellRing },
  { label: "Rapports", href: "/dashboard/rapports", icon: BarChart3 },
];

export function Sidebar({ isOpen = true, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => onClose?.()}
        />
      )}

      <aside
        className={cn(
          "fixed top-14 left-0 z-30 h-[calc(100vh-3.5rem)] w-64 border-r bg-background",
          "transform transition-transform duration-200 ease-in-out",
          "lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <nav className="p-4 space-y-1">
          {menuItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onClose?.()}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm",
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
          {user?.is_staff && (
            <Link
              href="/dashboard/admin"
              onClick={() => onClose?.()}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-sm",
                pathname.startsWith("/dashboard/admin")
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Shield className="h-5 w-5" />
              Administration
            </Link>
          )}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t">
          <Link
            href="/dashboard/parametres"
            onClick={() => onClose?.()}
            className={cn(
              "flex items-center gap-3 px-4 py-3 text-sm transition-colors",
              pathname === "/dashboard/parametres"
                ? "bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Settings className="h-5 w-5" />
            Paramètres
          </Link>
        </div>
      </aside>
    </>
  );
}