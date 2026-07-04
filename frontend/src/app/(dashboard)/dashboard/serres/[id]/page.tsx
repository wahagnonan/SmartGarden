"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getGreenhouse, getSensorDevices, getLatestReadings, ApiError, SensorDevice, SensorReading } from "@/services/api";
import { Home, ArrowLeft, MapPin, Loader2, AlertCircle, Thermometer, Droplets, Sun, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Greenhouse } from "@/services/api";

const SENSOR_TYPE_LABELS: Record<string, string> = {
  multi_sensor: "Multi Sensor",
  temperature: "Température",
  ph: "pH",
  humidity: "Humidité",
  soil_humidity: "Humidité sol",
  luminosity: "Luminosité",
  gas: "Gaz",
  water_level: "Niveau d'eau",
};

export default function SerreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const serreId = params.id as string;
  const [serre, setSerre] = useState<Greenhouse | null>(null);
  const [sensors, setSensors] = useState<SensorDevice[]>([]);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!serreId) return;
    Promise.all([
      getGreenhouse(serreId),
      getSensorDevices(serreId),
      getLatestReadings(serreId),
    ])
      .then(([serreData, sensorsData, readingsData]) => {
        setSerre(serreData);
        setSensors(sensorsData);
        setReadings(readingsData);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Erreur lors du chargement");
      })
      .finally(() => setIsLoading(false));
  }, [serreId]);

  function getLatestReading(deviceId: string): SensorReading | undefined {
    return readings.find((r) => r.device === deviceId);
  }

  function getMetricDisplay(reading: SensorReading | undefined): { temp: string | null; humidity: string | null; luminosity: string | null; soilHumidity: string | null } {
    if (!reading) return { temp: null, humidity: null, luminosity: null, soilHumidity: null };
    return {
      temp: reading.temperature !== null ? `${reading.temperature.toFixed(1)}°C` : null,
      humidity: reading.humidity !== null ? `${Math.round(reading.humidity)}%` : null,
      luminosity: reading.luminosity !== null ? `${Math.round(reading.luminosity)} lux` : null,
      soilHumidity: reading.soil_humidity !== null ? `${Math.round(reading.soil_humidity)}%` : null,
    };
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

  const latestReading = readings.length > 0 ? readings[0] : undefined;
  const metrics = getMetricDisplay(latestReading);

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

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Thermometer className="h-6 w-6 text-primary mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Température</p>
            <p className="text-lg font-bold">{metrics.temp ?? "--°C"}</p>
            <p className="text-[10px] text-muted-foreground">{metrics.temp ? "Dernière lecture" : "En attente"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Droplets className="h-6 w-6 text-blue-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Humidité</p>
            <p className="text-lg font-bold">{metrics.humidity ?? "--%"}</p>
            <p className="text-[10px] text-muted-foreground">{metrics.humidity ? "Dernière lecture" : "En attente"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Sun className="h-6 w-6 text-yellow-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Luminosité</p>
            <p className="text-lg font-bold">{metrics.luminosity ?? "-- lux"}</p>
            <p className="text-[10px] text-muted-foreground">{metrics.luminosity ? "Dernière lecture" : "En attente"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Droplets className="h-6 w-6 text-cyan-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">Humidité sol</p>
            <p className="text-lg font-bold">{metrics.soilHumidity ?? "--%"}</p>
            <p className="text-[10px] text-muted-foreground">{metrics.soilHumidity ? "Dernière lecture" : "En attente"}</p>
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
          <CardTitle className="text-sm">Informations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm text-muted-foreground">
          <p>
            Code d&apos;association :{" "}
            <span className="font-mono font-medium text-foreground">
              {serre?.pairing_code ?? "--"}
            </span>
          </p>
          <p>Créée le : {serre ? new Date(serre.created_at).toLocaleDateString("fr-FR") : "--"}</p>
          <p>Dernière mise à jour : {serre ? new Date(serre.updated_at).toLocaleDateString("fr-FR") : "--"}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Capteurs ({sensors.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {sensors.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Connectez des capteurs à cette serre pour voir les données en temps réel.
            </p>
          ) : (
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-2 px-2 font-medium">ID</th>
                    <th className="text-left py-2 px-2 font-medium">Type</th>
                    <th className="text-left py-2 px-2 font-medium">Statut</th>
                    <th className="text-left py-2 px-2 font-medium">Dernière lecture</th>
                  </tr>
                </thead>
                <tbody>
                  {sensors.map((sensor) => {
                    const sensorReading = getLatestReading(sensor.id);
                    const isOnline = sensor.last_seen_at
                      ? Date.now() - new Date(sensor.last_seen_at).getTime() < 5 * 60 * 1000
                      : false;
                    return (
                      <tr key={sensor.id} className="border-b last:border-0">
                        <td className="py-2 px-2 font-mono text-xs">{sensor.device_id}</td>
                        <td className="py-2 px-2">{SENSOR_TYPE_LABELS[sensor.sensor_type] || sensor.sensor_type}</td>
                        <td className="py-2 px-2">
                          <span className={`inline-flex items-center gap-1 text-xs ${isOnline ? "text-green-600" : "text-muted-foreground"}`}>
                            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                            {isOnline ? "En ligne" : "Hors ligne"}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-xs text-muted-foreground">
                          {sensorReading
                            ? new Date(sensorReading.created_at).toLocaleString("fr-FR")
                            : "Jamais"}
                        </td>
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