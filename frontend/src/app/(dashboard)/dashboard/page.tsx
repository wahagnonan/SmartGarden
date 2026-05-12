"use client";

import { StatsCard, AlertCard } from "@/components/dashboard/StatsCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/shared/hooks/useAuth";
import {
  Thermometer,
  Droplets,
  Sun,
  Sprout,
  AlertTriangle,
} from "lucide-react";

const stats = [
  {
    title: "Température moyenne",
    value: "22.4 °C",
    icon: <Thermometer className="h-6 w-6" />,
    trend: { value: 2.5, isPositive: false },
  },
  {
    title: "Humidité",
    value: "68 %",
    icon: <Droplets className="h-6 w-6" />,
    trend: { value: 5.1, isPositive: true },
  },
  {
    title: "Humidité du sol",
    value: "42 %",
    icon: <Sprout className="h-6 w-6" />,
    trend: { value: 8.3, isPositive: false },
  },
  {
    title: "Luminosité",
    value: "1 240 lux",
    icon: <Sun className="h-6 w-6" />,
    trend: { value: 12.7, isPositive: true },
  },
];

const alerts = [
  {
    title: "Humidité basse",
    message: "Serre principale — humidité du sol à 28%, irrigation recommandée.",
    type: "warning" as const,
  },
  {
    title: "Température élevée",
    message: "Serre nord — 38°C détecté, activation de la ventilation.",
    type: "error" as const,
  },
  {
    title: "Capteur hors ligne",
    message: "Capteur d'humidité #3 — plus de signal depuis 2h.",
    type: "warning" as const,
  },
  {
    title: "Système OK",
    message: "Irrigation automatique terminée avec succès.",
    type: "success" as const,
  },
];

const recentActivity = [
  { label: "Irrigation", detail: "Serre principale — 15L", time: "Il y a 30 min" },
  { label: "Ventilation", detail: "Serre nord — activée", time: "Il y a 1h" },
  { label: "Mesure", detail: "Température mise à jour", time: "Il y a 2h" },
  { label: "Alerte", detail: "Seuil de luminosité dépassé", time: "Il y a 3h" },
];

const weekDays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const tempData = [18, 21, 19, 23, 25, 22, 20];
const humData = [72, 65, 70, 58, 55, 60, 68];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          Bonjour, {user?.username || "invité"}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Voici l&apos;état de votre jardin aujourd&apos;hui.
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
                  <span className="text-[10px] text-muted-foreground">{v}°</span>
                  <div
                    className="w-full rounded-md bg-primary/80 transition-all"
                    style={{ height: `${(v / 30) * 100}%` }}
                  />
                  <span className="text-[10px] text-muted-foreground">{weekDays[i]}</span>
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
                  <span className="text-[10px] text-muted-foreground">{v}%</span>
                  <div
                    className="w-full rounded-md bg-blue-400/80 transition-all"
                    style={{ height: `${(v / 100) * 100}%` }}
                  />
                  <span className="text-[10px] text-muted-foreground">{weekDays[i]}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Alertes récentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.map((alert, i) => (
              <AlertCard key={i} {...alert} />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Activité récente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentActivity.map((item, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <div>
                  {i === 0 ? <Droplets className="h-4 w-4 text-blue-500 mt-0.5" /> :
                   i === 1 ? <Thermometer className="h-4 w-4 text-amber-500 mt-0.5" /> :
                   i === 2 ? <Sun className="h-4 w-4 text-yellow-500 mt-0.5" /> :
                   <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-muted-foreground text-xs">{item.detail}</p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">{item.time}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
