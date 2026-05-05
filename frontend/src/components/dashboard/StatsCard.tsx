import { ReactNode } from "react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export function StatsCard({ title, value, icon, trend, className = "" }: StatsCardProps) {
  return (
    <div className={`card bg-base-100 shadow-sm border border-base-200 ${className}`}>
      <div className="card-body p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-base-content/60">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {trend && (
              <p className={`text-xs mt-1 ${trend.isPositive ? "text-success" : "text-error"}`}>
                {trend.isPositive ? "+" : "-"}{Math.abs(trend.value)}%
              </p>
            )}
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon} />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AlertCardProps {
  title: string;
  message: string;
  type?: "info" | "warning" | "error" | "success";
  action?: ReactNode;
}

export function AlertCard({ title, message, type = "info", action }: AlertCardProps) {
  const alerts = {
    info: "alert-info",
    warning: "alert-warning",
    error: "alert-error",
    success: "alert-success",
  };

  return (
    <div className={`alert ${alerts[type]} shadow-sm`}>
      <div>
        <span className="font-medium">{title}</span>
        <span className="text-sm opacity-80 block">{message}</span>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}