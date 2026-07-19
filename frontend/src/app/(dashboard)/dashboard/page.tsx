"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { AlertBanner } from "@/components/dashboard/AlertBanner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/shared/hooks/useAuth";
import {
  getDashboardStats,
  createGreenhouse,
  CreateGreenhouseData,
  ApiError,
  DashboardStats,
  GREENHOUSE_TYPE_LABELS,
  GREENHOUSE_STATUS_LABELS,
} from "@/services/api";
import {
  Thermometer,
  Droplets,
  Sun,
  Sprout,
  Home,
  AlertTriangle,
  Settings2,
  Loader2,
  Plus,
  MapPin,
  ChevronRight,
  CalendarDays,
  BellRing,
  Wifi,
  WifiOff,
  Trees,
} from "lucide-react";

function daysBetween(from: string): number {
  const diff = new Date(from).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState<CreateGreenhouseData>({
    name: "",
    location: "",
    description: "",
  });

  useEffect(() => { loadStats(); }, []);

  async function loadStats() {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }

  function openCreateDialog() {
    setFormData({ name: "", location: "", description: "" });
    setSubmitError(null);
    setIsDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      setSubmitError(null);
      await createGreenhouse(formData);
      setIsDialogOpen(false);
      await loadStats();
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Erreur lors de la création");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const statCards = stats ? [
    { title: "Serres actives", value: stats.active_greenhouses, icon: <Home className="h-6 w-6" /> },
    { title: "Cultures en cours", value: stats.cultures_en_cours, icon: <Trees className="h-6 w-6" /> },
    {
      title: "Alertes critiques",
      value: stats.alertes_critiques,
      icon: <AlertTriangle className="h-6 w-6" />,
      trend: stats.alertes_critiques > 0 ? { value: stats.alertes_critiques, isPositive: false } : undefined,
    },
    { title: "Automatisations", value: stats.automatisations_actives, icon: <Settings2 className="h-6 w-6" /> },
  ] : [];

  const alerts = stats?.active_alerts && stats.active_alerts.length > 0
    ? stats.active_alerts
    : stats?.active_alerts && stats.active_alerts.length === 0
    ? []
    : stats && stats.active_greenhouses === 0
    ? [{ title: "Bienvenue sur SmartGarden", message: "Créez votre première serre pour commencer.", type: "info" as const }]
    : stats && stats.active_greenhouses > 0
    ? [{ title: "Tout va bien", message: "Aucune alerte active.", type: "success" as const }]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Bonjour, {user?.username || "invité"}
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            {stats
              ? `${stats.active_greenhouses} serre${stats.active_greenhouses > 1 ? "s" : ""} active${stats.active_greenhouses > 1 ? "s" : ""} · ${stats.automatisations_actives} automatisation${stats.automatisations_actives > 1 ? "s" : ""}`
              : "Aucune donnée disponible."}
          </p>
        </div>
        <Button onClick={openCreateDialog} className="bg-green-600 hover:bg-green-700 shrink-0">
          <Plus className="h-4 w-4 mr-2" />
          Ajouter une serre
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <StatsCard key={i} title={s.title} value={s.value} icon={s.icon} trend={s.trend} />
        ))}
      </div>

      <AlertBanner alerts={alerts as any} />

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="lg:col-span-2 xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Home className="h-4 w-4" />
              Mes serres
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!stats || stats.greenhouses.length === 0 ? (
              <div className="text-center py-8">
                <Home className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">Aucune serre pour le moment</p>
                <Button variant="outline" size="sm" onClick={openCreateDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  Créer une serre
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {stats.greenhouses.map((gh) => {
                  const reading = gh.latest_reading;
                  return (
                    <div
                      key={gh.id}
                      onClick={() => router.push(`/dashboard/serres/${gh.id}`)}
                      className="rounded-xl border bg-card p-4 hover:bg-accent/50 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Home className="h-4 w-4 text-primary" />
                          <span className="font-medium text-sm">{gh.name}</span>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                        <MapPin className="h-3 w-3" />
                        {gh.location}
                      </div>
                      {reading ? (
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <Thermometer className="h-3.5 w-3.5 text-red-500" />
                            <span className={reading.temperature !== null && reading.temperature > 35 ? "text-red-600 font-medium" : ""}>
                              {reading.temperature !== null ? `${reading.temperature.toFixed(1)}°C` : "--"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Droplets className="h-3.5 w-3.5 text-blue-500" />
                            <span className={reading.humidity !== null && reading.humidity < 30 ? "text-amber-600 font-medium" : ""}>
                              {reading.humidity !== null ? `${Math.round(reading.humidity)}%` : "--"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Sprout className="h-3.5 w-3.5 text-emerald-500" />
                            <span className={reading.soil_humidity !== null && reading.soil_humidity < 25 ? "text-amber-600 font-medium" : ""}>
                              {reading.soil_humidity !== null ? `${Math.round(reading.soil_humidity)}%` : "--"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Sun className="h-3.5 w-3.5 text-yellow-500" />
                            <span>{reading.luminosity !== null ? `${Math.round(reading.luminosity)} lux` : "--"}</span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground italic">En attente de données...</p>
                      )}
                      <div className="flex items-center gap-1 mt-3 pt-2 border-t text-[10px] text-muted-foreground/60">
                        {reading ? (
                          <>
                            <Wifi className="h-3 w-3 text-green-500" />
                            <span>Actif</span>
                            <span className="ml-auto">{formatTime(reading.created_at)}</span>
                          </>
                        ) : (
                          <>
                            <WifiOff className="h-3 w-3" />
                            <span>En attente</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <BellRing className="h-4 w-4" />
                Activité récente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {stats && stats.recent_readings.length > 0 ? stats.recent_readings.slice(0, 5).map((r) => (
                <div key={r.id} className="flex items-start gap-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-primary/40 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">
                      {r.device?.slice(0, 12) || "Capteur"} — {r.temperature !== null ? `${r.temperature.toFixed(1)}°C` : ""}{r.humidity !== null ? ` ${Math.round(r.humidity)}%` : ""}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground/60 shrink-0">{formatTime(r.created_at)}</span>
                </div>
              )) : (
                <p className="text-sm text-muted-foreground text-center py-4">Aucune activité récente.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                Prochaines récoltes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {stats && stats.upcoming_harvests.length > 0 ? stats.upcoming_harvests.map((c) => (
                <div key={c.id} className="flex items-start gap-3 text-sm">
                  <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                    <Trees className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.greenhouse_name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {c.estimated_harvest_date && (
                      <>
                        <p className="text-xs font-medium text-green-600">J+{daysBetween(c.estimated_harvest_date)}</p>
                        <p className="text-[10px] text-muted-foreground/60">{new Date(c.estimated_harvest_date).toLocaleDateString("fr-FR")}</p>
                      </>
                    )}
                  </div>
                </div>
              )) : (
                <p className="text-sm text-muted-foreground text-center py-4">Aucune récolte planifiée.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter une serre</DialogTitle>
            <DialogDescription>Créez une nouvelle serre dans votre tableau de bord.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 px-6">
            <div className="space-y-2">
              <Label htmlFor="name">Nom de la serre</Label>
              <Input id="name" placeholder="Serre principale" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Localisation</Label>
              <Input id="location" placeholder="Jardin arrière" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optionnel)</Label>
              <Input id="description" placeholder="Description..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>
            {submitError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-green-600 hover:bg-green-700">
                {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Création...</> : "Créer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}