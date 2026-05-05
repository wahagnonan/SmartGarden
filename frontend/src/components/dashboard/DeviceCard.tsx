"use client";

import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DeviceCardProps {
  name: string;
  value: string;
  status?: "online" | "offline" | "warning";
  icon: LucideIcon;
  lastUpdate?: string;
  className?: string;
}

const statusColors = {
  online: "#22c55e",
  offline: "#ef4444",
  warning: "#f59e0b",
};

export function DeviceCard({
  name,
  value,
  status = "online",
  icon: Icon,
  lastUpdate,
  className,
}: DeviceCardProps) {
  return (
    <Card className={cn("cursor-pointer hover:shadow-md transition-shadow", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">{name}</CardTitle>
          <div
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: statusColors[status] }}
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className="h-5 w-5" style={{ color: 'var(--sg-primary)' }} />
            <span className="text-lg font-bold" style={{ color: 'var(--sg-primary)' }}>
              {value}
            </span>
          </div>
          {lastUpdate && (
            <span className="text-xs text-muted-foreground">{lastUpdate}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Mock data for devices
export const mockDevices = [
  { id: 1, name: "Capteur Temperature", value: "24°C", status: "online" as const, lastUpdate: "Il y a 2 min" },
  { id: 2, name: "Capteur Humidite", value: "65%", status: "online" as const, lastUpdate: "Il y a 2 min" },
  { id: 3, name: "Pompe", value: "ON", status: "online" as const, lastUpdate: "Il y a 5 min" },
  { id: 4, name: "Lumiere", value: "OFF", status: "offline" as const, lastUpdate: "Il y a 1h" },
];