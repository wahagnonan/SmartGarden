"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getGreenhouse,
  getSensorDevices,
  getLatestReadings,
  getReadings,
  getCultures,
  getGreenhouseAlerts,
  toggleEquipment,
  ApiError,
  SensorDevice,
  SensorReading,
  Culture,
  GreenhouseAlert,
  ToggleEquipmentType,
  GREENHOUSE_TYPE_LABELS,
  GREENHOUSE_STATUS_LABELS,
} from "@/services/api";
import {
  Home, ArrowLeft, MapPin, Loader2, AlertCircle, Thermometer, Droplets, Sun,
  Wifi, WifiOff, Building2, Trees, CalendarDays, Clock, AlertTriangle,
  Gauge, Sprout, History, Activity, Settings, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SensorGauge } from "@/components/dashboard/SensorGauge";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { cn } from "@/lib/utils";
import type { Greenhouse } from "@/services/api";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700 border-emerald-200",
  maintenance: "bg-amber-100 text-amber-700 border-amber-200",
  offline: "bg-red-100 text-red-700 border-red-200",
  setup: "bg-blue-100 text-blue-700 border-blue-200",
};

const SENSOR_TYPE_LABELS: Record<string, string> = {
  multi_sensor: "Multi Sensor",
  temperature: "Température",
  ph: "pH",
  humidity: "Humidité air",
  soil_humidity: "Humidité sol",
  luminosity: "Luminosité",
  gas: "Gaz",
  water_level: "Niveau d'eau",
};

const TABS = [
  { key: "overview", label: "Vue d'ensemble", icon: Home },
  { key: "sensors", label: "Capteurs", icon: Gauge },
  { key: "cultures", label: "Cultures", icon: Trees },
  { key: "history", label: "Historique", icon: Clock },
];

export default function SerreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const serreId = params.id as string;

  const [serre, setSerre] = useState<Greenhouse | null>(null);
  const [sensors, setSensors] = useState<SensorDevice[]>([]);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [cultures, setCultures] = useState<Culture[]>([]);
  const [alerts, setAlerts] = useState<GreenhouseAlert[]>([]);
  const [readingsHistory, setReadingsHistory] = useState<SensorReading[]>([]);
  const [equipment, setEquipment] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [toggling, setToggling] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  const load = useCallback(async () => {
    if (!serreId) return;
    try {
      setIsLoading(true);
      const [serreData, sensorsData, readingsData, culturesData, alertsData] = await Promise.all([
        getGreenhouse(serreId),
        getSensorDevices(serreId),
        getLatestReadings(serreId),
        getCultures(serreId),
        getGreenhouseAlerts(serreId),
      ]);
      setSerre(serreData);
      setSensors(sensorsData);
      setReadings(readingsData);
      setCultures(culturesData);
      setAlerts(alertsData);
      setEquipment(serreData.equipment_states || {});
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors du chargement");
    } finally {
      setIsLoading(false);
    }
  }, [serreId]);

  useEffect(() => { load(); }, [load]);

  const loadHistory = useCallback(async () => {
    if (!serreId) return;
    try {
      const data = await getReadings(serreId, 50);
      setReadingsHistory(data);
    } catch { /* ignore */ }
  }, [serreId]);

  useEffect(() => {
    if (activeTab === "history") loadHistory();
  }, [activeTab, loadHistory]);

  function getLatestReading(deviceId: string): SensorReading | undefined {
    return readings.find((r) => r.device === deviceId);
  }

  function getMetricValue(reading: SensorReading | undefined): { temp: number | null; humidity: number | null; soilHumidity: number | null; luminosity: number | null } {
    if (!reading) return { temp: null, humidity: null, soilHumidity: null, luminosity: null };
    return {
      temp: reading.temperature,
      humidity: reading.humidity,
      soilHumidity: reading.soil_humidity,
      luminosity: reading.luminosity,
    };
  }

  async function handleToggle(equipmentKey: ToggleEquipmentType) {
    setToggling(equipmentKey);
    const newState = !equipment[equipmentKey];
    setEquipment((prev) => ({ ...prev, [equipmentKey]: newState }));
    try {
      const result = await toggleEquipment(serreId, equipmentKey, newState);
      setEquipment(result);
    } catch {
      setEquipment((prev) => ({ ...prev, [equipmentKey]: !newState }));
    } finally {
      setToggling(null);
    }
  }

  const latestReading = readings.length > 0 ? readings[0] : undefined;
  const metrics = getMetricValue(latestReading);
  const onlineSensors = sensors.filter((s) => s.last_seen_at && now - new Date(s.last_seen_at).getTime() < 5 * 60 * 1000).length;

  if (isLoading && !serre) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error && !serre) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/serres")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/serres/${serreId}/settings`)} title="Paramètres">
            <Settings className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" />
              <h1 className="text-xl font-bold">{serre?.name}</h1>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5 flex-wrap">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{serre?.city || serre?.location || "--"}{serre?.country ? `, ${serre.country}` : ""}</span>
              <span className="text-muted-foreground/40">·</span>
              <Building2 className="h-4 w-4 shrink-0" />
              <span>{serre?.greenhouse_type_display || "--"}</span>
              <span className="text-muted-foreground/40">·</span>
              <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full border", STATUS_STYLES[serre?.status || ""])}>
                {serre?.status_display || "--"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-1 border-b overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors shrink-0",
                activeTab === tab.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="flex items-stretch gap-3 overflow-x-auto pb-2">
            <SensorGauge value={metrics.temp} max={50} min={0} optimalMin={15} optimalMax={35} label="Température" unit="°C" color="#ef4444" />
            <SensorGauge value={metrics.humidity} max={100} min={0} optimalMin={30} optimalMax={80} label="Humidité air" unit="%" color="#3b82f6" />
            <SensorGauge value={metrics.soilHumidity} max={100} min={0} optimalMin={25} optimalMax={70} label="Humidité sol" unit="%" color="#22c55e" />
            <SensorGauge value={metrics.luminosity} max={2000} min={0} label="Luminosité" unit="lux" color="#eab308" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Actions rapides
              </CardTitle>
            </CardHeader>
            <CardContent>
              <QuickActions equipment={equipment} toggling={toggling} onToggle={handleToggle} />
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Alertes ({alerts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {alerts.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Aucune alerte active.</p>
                ) : (
                  alerts.slice(0, 5).map((alert, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex items-start gap-2 p-2.5 rounded-lg border text-xs",
                        alert.type === "error" ? "bg-red-50 border-red-200 text-red-800" :
                        alert.type === "warning" ? "bg-amber-50 border-amber-200 text-amber-800" :
                        "bg-blue-50 border-blue-200 text-blue-800",
                      )}
                    >
                      <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{alert.title}</p>
                        <p className="opacity-80">{alert.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Informations
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Type</p>
                  <p className="font-medium">{serre?.greenhouse_type_display || "--"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Statut</p>
                  <span className={cn("inline-block text-[10px] font-medium px-2 py-0.5 rounded-full border mt-0.5", STATUS_STYLES[serre?.status || ""])}>
                    {serre?.status_display || "--"}
                  </span>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Surface</p>
                  <p className="font-medium">{serre?.surface ? `${serre.surface} m²` : "--"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Capteurs</p>
                  <p className="font-medium">{onlineSensors}/{sensors.length} en ligne</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Code association</p>
                  <p className="font-mono text-xs">{serre?.pairing_code ?? "--"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Créée le</p>
                  <p className="font-medium text-xs">{serre ? new Date(serre.created_at).toLocaleDateString("fr-FR") : "--"}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === "sensors" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Capteurs ({sensors.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {sensors.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Aucun capteur connecté à cette serre.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2.5 px-3 font-medium">ID</th>
                      <th className="text-left py-2.5 px-3 font-medium">Type</th>
                      <th className="text-left py-2.5 px-3 font-medium">Statut</th>
                      <th className="text-left py-2.5 px-3 font-medium">Dernière lecture</th>
                      <th className="text-left py-2.5 px-3 font-medium hidden lg:table-cell">Batterie</th>
                      <th className="text-left py-2.5 px-3 font-medium hidden lg:table-cell">Valeur</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sensors.map((sensor) => {
                      const sensorReading = getLatestReading(sensor.id);
                      const isOnline = sensor.last_seen_at
                        ? now - new Date(sensor.last_seen_at).getTime() < 5 * 60 * 1000
                        : false;
                      return (
                        <tr key={sensor.id} className="border-b last:border-0 hover:bg-muted/20">
                          <td className="py-2.5 px-3 font-mono text-xs max-w-[100px] truncate">{sensor.device_id}</td>
                          <td className="py-2.5 px-3">{SENSOR_TYPE_LABELS[sensor.sensor_type] || sensor.sensor_type}</td>
                          <td className="py-2.5 px-3">
                            <span className={cn("inline-flex items-center gap-1 text-xs", isOnline ? "text-green-600" : "text-muted-foreground")}>
                              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                              {isOnline ? "En ligne" : "Hors ligne"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-muted-foreground">
                            {sensorReading
                              ? new Date(sensorReading.created_at).toLocaleString("fr-FR")
                              : "Jamais"}
                          </td>
                          <td className="py-2.5 px-3 hidden lg:table-cell">
                            <span className="text-xs text-muted-foreground">--</span>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-muted-foreground hidden lg:table-cell">
                            {sensorReading ? (
                              <>
                                {sensorReading.temperature !== null && `${sensorReading.temperature.toFixed(1)}°C`}
                                {sensorReading.humidity !== null && ` ${Math.round(sensorReading.humidity)}%`}
                                {sensorReading.luminosity !== null && ` ${Math.round(sensorReading.luminosity)} lux`}
                                {sensorReading.soil_humidity !== null && ` ${Math.round(sensorReading.soil_humidity)}%`}
                              </>
                            ) : "--"}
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
      )}

      {activeTab === "cultures" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cultures.length === 0 ? (
            <Card className="sm:col-span-2 lg:col-span-3">
              <CardContent className="text-center py-12">
                <Trees className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Aucune culture enregistrée pour cette serre.</p>
              </CardContent>
            </Card>
          ) : (
            cultures.map((c) => (
              <Card key={c.id}>
                <CardContent className="pt-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Trees className="h-5 w-5 text-green-500 shrink-0" />
                    <CardTitle className="text-base">{c.name}</CardTitle>
                  </div>
                  <div className="space-y-1.5 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Planté : {c.planted_at ? new Date(c.planted_at).toLocaleDateString("fr-FR") : "--"}
                    </p>
                    <p className="flex items-center gap-2">
                      <Sprout className="h-3.5 w-3.5" />
                      Récolte : {c.estimated_harvest_date ? new Date(c.estimated_harvest_date).toLocaleDateString("fr-FR") : "--"}
                    </p>
                  </div>
                  <div className="mt-3 pt-3 border-t">
                    <span className={cn(
                      "text-xs font-medium px-2 py-0.5 rounded-full",
                      c.status === "growing" ? "bg-green-100 text-green-700" :
                      c.status === "planned" ? "bg-blue-100 text-blue-700" :
                      "bg-muted text-muted-foreground",
                    )}>
                      {c.status === "growing" ? "En croissance" : c.status === "planned" ? "Planifiée" : "Récoltée"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === "history" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <History className="h-4 w-4" />
              Historique des relevés
            </CardTitle>
          </CardHeader>
          <CardContent>
            {readingsHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Aucun historique disponible.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2.5 px-3 font-medium">Date</th>
                      <th className="text-left py-2.5 px-3 font-medium">Température</th>
                      <th className="text-left py-2.5 px-3 font-medium hidden sm:table-cell">Humidité</th>
                      <th className="text-left py-2.5 px-3 font-medium hidden md:table-cell">Sol</th>
                      <th className="text-left py-2.5 px-3 font-medium hidden lg:table-cell">Luminosité</th>
                    </tr>
                  </thead>
                  <tbody>
                    {readingsHistory.map((r) => (
                      <tr key={r.id} className="border-b last:border-0 hover:bg-muted/20">
                        <td className="py-2 px-3 text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleString("fr-FR")}
                        </td>
                        <td className="py-2 px-3">
                          <span className={r.temperature !== null && r.temperature > 35 ? "text-red-600 font-medium" : ""}>
                            {r.temperature !== null ? `${r.temperature.toFixed(1)}°C` : "--"}
                          </span>
                        </td>
                        <td className="py-2 px-3 hidden sm:table-cell">
                          <span className={r.humidity !== null && r.humidity < 30 ? "text-amber-600 font-medium" : ""}>
                            {r.humidity !== null ? `${Math.round(r.humidity)}%` : "--"}
                          </span>
                        </td>
                        <td className="py-2 px-3 hidden md:table-cell">
                          <span className={r.soil_humidity !== null && r.soil_humidity < 25 ? "text-amber-600 font-medium" : ""}>
                            {r.soil_humidity !== null ? `${Math.round(r.soil_humidity)}%` : "--"}
                          </span>
                        </td>
                        <td className="py-2 px-3 hidden lg:table-cell text-muted-foreground">
                          {r.luminosity !== null ? `${Math.round(r.luminosity)} lux` : "--"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
