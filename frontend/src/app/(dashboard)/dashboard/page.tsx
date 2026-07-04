"use client";

import { useEffect, useState } from "react";
import { StatsCard, AlertCard } from "@/components/dashboard/StatsCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/shared/hooks/useAuth";
import { getLatestReadings, getGreenhouses, SensorReading } from "@/services/api";
import {
  Thermometer,
  Droplets,
  Sun,
  Sprout,
  AlertTriangle,
  Loader2,
} from "lucide-react";

const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export default function DashboardPage() {
  const { user } = useAuth();
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [greenhouseCount, setGreenhouseCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getLatestReadings(),
      getGreenhouses(),
    ])
      .then(([readingsData, greenhousesData]) => {
        setReadings(readingsData);
        setGreenhouseCount(greenhousesData.length);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  function aggregateMetric(metric: keyof SensorReading): number | null {
    const values = readings
      .map((r) => r[metric])
      .filter((v): v is number => v !== null && typeof v === "number");
    if (values.length === 0) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  const avgTemp = aggregateMetric("temperature");
  const avgHumidity = aggregateMetric("humidity");
  const avgSoilHumidity = aggregateMetric("soil_humidity");
  const avgLuminosity = aggregateMetric("luminosity");

  const stats = [
    {
      title: "Température moyenne",
      value: avgTemp !== null ? `${avgTemp.toFixed(1)} °C` : "-- °C",
      icon: <Thermometer className="h-6 w-6" />,
    },
    {
      title: "Humidité",
      value: avgHumidity !== null ? `${Math.round(avgHumidity)} %` : "-- %",
      icon: <Droplets className="h-6 w-6" />,
    },
    {
      title: "Humidité du sol",
      value: avgSoilHumidity !== null ? `${Math.round(avgSoilHumidity)} %` : "-- %",
      icon: <Sprout className="h-6 w-6" />,
    },
    {
      title: "Luminosité",
      value: avgLuminosity !== null ? `${Math.round(avgLuminosity)} lux` : "-- lux",
      icon: <Sun className="h-6 w-6" />,
    },
  ];

  const alerts: { title: string; message: string; type: "info" | "warning" | "error" | "success" }[] = readings.length === 0
    ? [
        {
          title: "Bienvenue sur SmartGarden",
          message: `Connectez vos capteurs pour commencer à surveiller votre serre.`,
          type: "info",
        },
      ]
    : readings.flatMap((r) => {
        const items: { title: string; message: string; type: "info" | "warning" | "error" | "success" }[] = [];
        if (r.temperature !== null && r.temperature > 35) {
          items.push({ title: "Température élevée", message: `${r.temperature}°C détecté`, type: "error" });
        }
        if (r.humidity !== null && r.humidity < 30) {
          items.push({ title: "Humidité basse", message: `Humidité à ${r.humidity}%`, type: "warning" });
        }
        if (r.soil_humidity !== null && r.soil_humidity < 25) {
          items.push({ title: "Sol sec", message: `Humidité sol à ${r.soil_humidity}%`, type: "warning" });
        }
        return items.length ? items : [{ title: "Système OK", message: "Tous les paramètres sont dans la norme.", type: "success" }];
      });

  const recentActivity = readings.slice(0, 4).map((r) => ({
    label: "Lecture capteur",
    detail: `${r.device} — ${new Date(r.created_at).toLocaleTimeString("fr-FR")}`,
    time: new Date(r.created_at).toLocaleDateString("fr-FR"),
  }));

  const tempData = readings.length > 0
    ? readings.slice(0, 7).map((r) => r.temperature ?? 0)
    : [18, 21, 19, 23, 25, 22, 20];
  const humData = readings.length > 0
    ? readings.slice(0, 7).map((r) => r.humidity ?? 50)
    : [72, 65, 70, 58, 55, 60, 68];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Bonjour, {user?.username || "invité"}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {greenhouseCount > 0
            ? `${greenhouseCount} serre${greenhouseCount > 1 ? "s" : ""} — ${readings.length} lecture${readings.length > 1 ? "s" : ""} récente${readings.length > 1 ? "s" : ""}`
            : "Aucune serre configurée. Commencez par en créer une."}
        </p>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <StatsCard key={i} {...stat} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Température
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex items-end gap-1 h-28">
              {tempData.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">{Math.round(v)}°</span>
                  <div
                    className="w-full rounded-md bg-primary/80 transition-all"
                    style={{ height: `${Math.min((v / 50) * 100, 100)}%` }}
                  />
                  <span className="text-[10px] text-muted-foreground">{weekDays[i % 7]}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Humidité
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex items-end gap-1 h-28">
              {humData.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">{Math.round(v)}%</span>
                  <div
                    className="w-full rounded-md bg-blue-400/80 transition-all"
                    style={{ height: `${Math.min(v, 100)}%` }}
                  />
                  <span className="text-[10px] text-muted-foreground">{weekDays[i % 7]}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Alertes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.length > 0 ? alerts.slice(0, 4).map((alert, i) => (
              <AlertCard key={i} {...alert} />
            )) : (
              <p className="text-sm text-muted-foreground">Aucune alerte pour le moment.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Activité récente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentActivity.length > 0 ? recentActivity.map((item, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <div>
                  <Droplets className="h-4 w-4 text-blue-500 mt-0.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-muted-foreground text-xs">{item.detail}</p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">{item.time}</span>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground">Aucune activité récente.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}