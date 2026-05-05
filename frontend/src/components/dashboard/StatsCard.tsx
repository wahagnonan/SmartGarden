"use client";

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  className?: string;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  trendUp,
  className,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border p-6 shadow-sm",
        className
      )}
      style={{ backgroundColor: 'var(--sg-surface)' }}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium" style={{ color: 'var(--sg-text)' }}>
            {title}
          </p>
          <p className="text-3xl font-bold" style={{ color: 'var(--sg-primary)' }}>
            {value}
          </p>
          {trend && (
            <p
              className="text-xs font-medium"
              style={{ color: trendUp ? '#22c55e' : '#ef4444' }}
            >
              {trend}
            </p>
          )}
        </div>
        <div
          className="rounded-lg p-3"
          style={{ backgroundColor: 'rgba(30, 77, 43, 0.1)' }}
        >
          <Icon className="h-6 w-6" style={{ color: 'var(--sg-primary)' }} />
        </div>
      </div>
    </div>
  );
}