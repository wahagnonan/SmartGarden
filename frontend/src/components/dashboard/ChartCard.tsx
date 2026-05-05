"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ChartCardProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({ title, children, className }: ChartCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

// Simple bar chart component (static)
export function SimpleBarChart() {
  const data = [
    { label: "Lun", value: 65 },
    { label: "Mar", value: 45 },
    { label: "Mer", value: 80 },
    { label: "Jeu", value: 55 },
    { label: "Ven", value: 70 },
    { label: "Sam", value: 60 },
    { label: "Dim", value: 50 },
  ];

  const maxValue = Math.max(...data.map((d) => d.value));

  return (
    <div className="flex items-end justify-between gap-2 h-32">
      {data.map((item, index) => (
        <div key={index} className="flex flex-col items-center gap-1 flex-1">
          <div
            className="w-full rounded-t"
            style={{
              height: `${(item.value / maxValue) * 100}%`,
              backgroundColor: index === 3 ? 'var(--sg-secondary)' : 'var(--sg-primary)',
              opacity: index === 3 ? 1 : 0.6,
            }}
          />
          <span className="text-xs text-muted-foreground">{item.label}</span>
        </div>
      ))}
    </div>
  );
}