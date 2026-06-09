"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getGreenhouse, getLatestReadings, ApiError } from "@/services/api";
import {
  Home, ArrowLeft, MapPin, Loader2, AlertCircle,
  Thermometer, Droplets, Sun, Copy, Check, FlaskConical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Greenhouse, SensorReading } from "@/services/api";

function formatValue(value: number | null, unit: string, decimals = 1): string {
  if (value === null || value === undefined) return "--";
  return `${value.toFixed(decimals)} ${unit}`;
}

function lastSeen(createdAt: string): string {
  const diff = Date.now() - new Date(createdAt).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Il y a ${h}h`;
  return new Date(createdAt).toLocaleDateString("fr-FR");
}

function statusLabel(createdAt: string): { label: string; color: string } {
  const diff = Date.now() - new Date(createdAt).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 5) return { label: "En ligne", color: "text-green-600" };
  if (min < 60) return { label: "Récent", color: "text-yellow-600" };
  return { label: "Hors ligne", color: "text-destructive" };
}

export default function SerreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const serreId = params.id as string;
  const [serre, setSerre] = useState<Greenhouse | null>(null);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!serreId) return;
    Promise.all([
      getGreenhouse(serreId),
      getLatestReadings(serreId),
    ])
      .then(([serreData, readingsData]) => {
        setSerre(serreData);
        setReadings(readingsData);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Erreur lors du chargement");
      })
      .finally(() => setIsLoading(false));
  }, [serreId]);

  function mergeValues(values: SensorReading[]) {
    const out: Record<string, number | null> = {
      temperature: null, humidity: null, luminosity: null, soil_humidity: null, ph: null, water_level: null,
    };
    for (const v of values) {
      if (v.temperature !== null) out.temperature = v.temperature;
      if (v.humidity !== null) out.humidity = v.humidity;
      if (v.luminosity !== null) out.luminosity = v.luminosity;
      if (v.soil_humidity !== null) out.soil_humidity = v.soil_humidity;
      if (v.ph !== null) out.ph = v.ph;
      if (v.water_level !== null) out.water_level = v.water_level;
    }
    return out;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const vals = mergeValues(readings);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/serres")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" />
              <h1 className="text-xl font-bold">{serre?.name}</h1>
            </div>
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
              <MapPin className="h-4 w-4" />
              {serre?.location}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="p-4 text-center">
            <Thermometer className="h-6 w-6 text-primary mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Température</p>
            <p className="text-lg font-bold">{formatValue(vals.temperature, "°C")}</p>
            <p className="text-[10px] text-muted-foreground">
              {readings.length > 0 ? lastSeen(readings[0].created_at) : "En attente"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Droplets className="h-6 w-6 text-blue-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Humidité air</p>
            <p className="text-lg font-bold">{formatValue(vals.humidity, "%", 0)}</p>
            <p className="text-[10px] text-muted-foreground">
              {readings.length > 0 ? lastSeen(readings[0].created_at) : "En attente"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Sun className="h-6 w-6 text-yellow-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Luminosité</p>
            <p className="text-lg font-bold">{formatValue(vals.luminosity, "lux", 0)}</p>
            <p className="text-[10px] text-muted-foreground">
              {readings.length > 0 ? lastSeen(readings[0].created_at) : "En attente"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Droplets className="h-6 w-6 text-cyan-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Humidité sol</p>
            <p className="text-lg font-bold">{formatValue(vals.soil_humidity, "%")}</p>
            <p className="text-[10px] text-muted-foreground">
              {readings.length > 0 ? lastSeen(readings[0].created_at) : "En attente"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <FlaskConical className="h-6 w-6 text-purple-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">pH</p>
            <p className="text-lg font-bold">{formatValue(vals.ph, "")}</p>
            <p className="text-[10px] text-muted-foreground">
              {readings.length > 0 ? lastSeen(readings[0].created_at) : "En attente"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Droplets className="h-6 w-6 text-blue-700 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Niveau eau</p>
            <p className="text-lg font-bold">{formatValue(vals.water_level, "%", 0)}</p>
            <p className="text-[10px] text-muted-foreground">
              {readings.length > 0 ? lastSeen(readings[0].created_at) : "En attente"}
            </p>
          </CardContent>
        </Card>
      </div>

      {serre?.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{serre.description}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Code d'appairage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <code className="px-3 py-1.5 rounded-md bg-muted font-mono text-sm font-bold tracking-wider">
              {serre?.pairing_code}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(serre?.pairing_code || "");
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copié" : "Copier"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Utilisez ce code pour appairer vos capteurs à cette serre.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Informations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm text-muted-foreground">
          <p>Créée le : {serre ? new Date(serre.created_at).toLocaleDateString("fr-FR") : "--"}</p>
          <p>Dernière mise à jour : {serre ? new Date(serre.updated_at).toLocaleDateString("fr-FR") : "--"}</p>
          <p>Statut : {serre?.is_active ? "Active" : "Inactive"}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            Capteurs ({readings.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {readings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Connectez des capteurs à cette serre pour voir les données en temps réel.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-2 px-2 font-medium">Type</th>
                    <th className="text-left py-2 px-2 font-medium">Valeur</th>
                    <th className="text-left py-2 px-2 font-medium">Statut</th>
                    <th className="text-left py-2 px-2 font-medium">Dernière lecture</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((r) => {
                    const status = statusLabel(r.created_at);
                    const valueLabels: Record<string, string> = {
                      temperature: `${formatValue(r.temperature, "°C")}`,
                      humidity: `${formatValue(r.humidity, "%", 0)}`,
                      soil_humidity: `${formatValue(r.soil_humidity, "%")}`,
                      luminosity: `${formatValue(r.luminosity, "lux", 0)}`,
                      ph: `${formatValue(r.ph, "")}`,
                      water_level: `${formatValue(r.water_level, "%", 0)}`,
                    };
                    const label = r.raw_payload?.sensor_type as string || r.id.slice(0, 8);
                    return (
                      <tr key={r.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="py-2 px-2 font-medium">{label}</td>
                        <td className="py-2 px-2">
                          {Object.entries(valueLabels).filter(([k]) => r[k as keyof SensorReading] !== null).map(([k, v]) => (
                            <span key={k} className="mr-3 text-xs">{k}: {v}</span>
                          ))}
                        </td>
                        <td className={`py-2 px-2 text-xs font-medium ${status.color}`}>{status.label}</td>
                        <td className="py-2 px-2 text-xs text-muted-foreground">{lastSeen(r.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
