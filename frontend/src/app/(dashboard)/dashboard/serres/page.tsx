"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Home,
  MapPin,
  Trash2,
  Plus,
  Loader2,
  AlertCircle,
  Edit,
  ChevronRight,
  Search,
  LayoutGrid,
  List,
  Building2,
  Lightbulb,
  Layers,
  ArrowUpDown,
  Ruler,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  getGreenhouses,
  createGreenhouse,
  updateGreenhouse,
  deleteGreenhouse,
  Greenhouse,
  CreateGreenhouseData,
  ApiError,
  GREENHOUSE_TYPE_LABELS,
  GREENHOUSE_STATUS_LABELS,
} from "@/services/api";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<string, React.ReactNode> = {
  tunnel: <Building2 className="h-4 w-4" />,
  glass: <Home className="h-4 w-4" />,
  multi_span: <Layers className="h-4 w-4" />,
  dome: <Lightbulb className="h-4 w-4" />,
  vertical: <ArrowUpDown className="h-4 w-4" />,
};

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700 border-emerald-200",
  maintenance: "bg-amber-100 text-amber-700 border-amber-200",
  offline: "bg-red-100 text-red-700 border-red-200",
  setup: "bg-blue-100 text-blue-700 border-blue-200",
};

export default function SerresPage() {
  const router = useRouter();
  const [greenhouses, setGreenhouses] = React.useState<Greenhouse[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [editingSerre, setEditingSerre] = React.useState<Greenhouse | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState<CreateGreenhouseData>({
    name: "",
    greenhouse_type: "tunnel",
    status: "active",
    surface: null,
    city: "",
    country: "",
    location: "",
    description: "",
  });

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  React.useEffect(() => {
    loadGreenhouses();
  }, [debouncedSearch, statusFilter]);

  async function loadGreenhouses() {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getGreenhouses(debouncedSearch || undefined, statusFilter || undefined);
      setGreenhouses(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Erreur lors du chargement des serres");
      }
    } finally {
      setIsLoading(false);
    }
  }

  function openCreateDialog() {
    setEditingSerre(null);
    setFormData({
      name: "",
      greenhouse_type: "tunnel",
      status: "active",
      surface: null,
      city: "",
      country: "",
      location: "",
      description: "",
    });
    setSubmitError(null);
    setIsDialogOpen(true);
  }

  function openEditDialog(serre: Greenhouse) {
    setEditingSerre(serre);
    setFormData({
      name: serre.name,
      greenhouse_type: serre.greenhouse_type,
      status: serre.status,
      surface: serre.surface,
      city: serre.city,
      country: serre.country,
      location: serre.location,
      description: serre.description || "",
    });
    setSubmitError(null);
    setIsDialogOpen(true);
  }

  function closeDialog() {
    setIsDialogOpen(false);
    setEditingSerre(null);
  }

  function getLocalisation(serre: Greenhouse): string {
    const parts = [serre.city, serre.country].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : serre.location || "Localisation non définie";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      setSubmitError(null);

      const payload = {
        ...formData,
        surface: formData.surface === null ? undefined : formData.surface,
      };

      if (editingSerre) {
        await updateGreenhouse(editingSerre.id, payload);
      } else {
        await createGreenhouse(payload);
      }

      closeDialog();
      await loadGreenhouses();
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Erreur lors de l'enregistrement");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteGreenhouse(id);
      setDeleteConfirmId(null);
      await loadGreenhouses();
    } catch {
      setError("Erreur lors de la suppression");
    }
  }

  if (isLoading && greenhouses.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Chargement des serres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mes Serres</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {greenhouses.length} serre{greenhouses.length !== 1 ? "s" : ""} enregistrée{greenhouses.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={openCreateDialog} className="bg-green-600 hover:bg-green-700">
          <Plus className="h-4 w-4 mr-2" />
          Créer une serre
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, ville, pays..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-lg border bg-background px-3 text-sm text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Tous les statuts</option>
          {Object.entries(GREENHOUSE_STATUS_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <div className="flex border rounded-lg overflow-hidden shrink-0">
          <button
            onClick={() => setViewMode("grid")}
            className={cn("p-2 transition-colors", viewMode === "grid" ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
            title="Mode grille"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={cn("p-2 transition-colors", viewMode === "list" ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
            title="Mode liste"
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingSerre ? "Modifier la serre" : "Créer une nouvelle serre"}
            </DialogTitle>
            <DialogDescription>
              {editingSerre
                ? "Modifiez les informations de votre serre."
                : "Ajoutez une nouvelle serre à votre jardin."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 px-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label htmlFor="name">Nom de la serre</Label>
                <Input id="name" placeholder="Serre principale" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <select
                  id="type"
                  value={formData.greenhouse_type}
                  onChange={(e) => setFormData({ ...formData, greenhouse_type: e.target.value })}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {Object.entries(GREENHOUSE_TYPE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Statut</Label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {Object.entries(GREENHOUSE_STATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="surface">Surface (m²)</Label>
                <Input id="surface" type="number" min="0" step="0.1" placeholder="50" value={formData.surface ?? ""} onChange={(e) => setFormData({ ...formData, surface: e.target.value ? parseFloat(e.target.value) : null })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">Ville</Label>
                <Input id="city" placeholder="Paris" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Pays</Label>
                <Input id="country" placeholder="France" value={formData.country} onChange={(e) => setFormData({ ...formData, country: e.target.value })} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="location">Adresse complète (optionnel)</Label>
                <Input id="location" placeholder="123 rue du Jardin" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="description">Description (optionnel)</Label>
                <Input id="description" placeholder="Description de la serre..." value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
            </div>
            {submitError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>Annuler</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-green-600 hover:bg-green-700">
                {isSubmitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-2" />Enregistrement...</>
                ) : (
                  editingSerre ? "Enregistrer" : "Créer"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {greenhouses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Home className="h-12 w-12 mb-4 text-primary" />
            <CardTitle className="text-lg mb-2">Aucune serre</CardTitle>
            <p className="text-center text-muted-foreground mb-4">
              {debouncedSearch || statusFilter
                ? "Aucune serre ne correspond à votre recherche."
                : "Vous n'avez pas encore de serre enregistrée."}
            </p>
            <Button onClick={openCreateDialog} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Créer une serre
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {greenhouses.map((serre) => (
            <Card key={serre.id} className="relative group cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="pt-5" onClick={() => router.push(`/dashboard/serres/${serre.id}`)}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      {TYPE_ICONS[serre.greenhouse_type] || <Home className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="text-base truncate">{serre.name}</CardTitle>
                      <p className="text-xs text-muted-foreground">{serre.greenhouse_type_display}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity mt-1 shrink-0" />
                </div>

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{getLocalisation(serre)}</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                  {serre.surface && (
                    <span className="flex items-center gap-1">
                      <Ruler className="h-3 w-3" />
                      {serre.surface} m²
                    </span>
                  )}
                </div>

                {serre.description && (
                  <p className="text-xs text-muted-foreground/70 line-clamp-2 mb-3">{serre.description}</p>
                )}

                <div className="flex items-center justify-between pt-3 border-t">
                  <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full border", STATUS_STYLES[serre.status])}>
                    {serre.status_display}
                  </span>
                  <span className="text-[10px] text-muted-foreground/50">
                    {new Date(serre.created_at).toLocaleDateString("fr-FR")}
                  </span>
                </div>
              </CardContent>

              <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {deleteConfirmId === serre.id ? (
                  <>
                    <Button variant="destructive" size="icon-xs" onClick={(e) => { e.stopPropagation(); handleDelete(serre.id); }} title="Confirmer">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null); }} title="Annuler">
                      ✕
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); openEditDialog(serre); }} title="Modifier">
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(serre.id); }} title="Supprimer">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Nom</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Type</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden md:table-cell">Localisation</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground hidden lg:table-cell">Surface</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Statut</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {greenhouses.map((serre) => (
                <tr
                  key={serre.id}
                  onClick={() => router.push(`/dashboard/serres/${serre.id}`)}
                  className="border-b last:border-0 hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        {TYPE_ICONS[serre.greenhouse_type] || <Home className="h-3.5 w-3.5" />}
                      </div>
                      <div>
                        <p className="font-medium">{serre.name}</p>
                        {serre.description && <p className="text-xs text-muted-foreground line-clamp-1">{serre.description}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">{serre.greenhouse_type_display}</td>
                  <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">
                    <span className="truncate block max-w-[200px]">{getLocalisation(serre)}</span>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden lg:table-cell">{serre.surface ? `${serre.surface} m²` : "--"}</td>
                  <td className="py-3 px-4">
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full border", STATUS_STYLES[serre.status])}>
                      {serre.status_display}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); openEditDialog(serre); }} title="Modifier">
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      {deleteConfirmId === serre.id ? (
                        <>
                          <Button variant="destructive" size="icon-xs" onClick={(e) => { e.stopPropagation(); handleDelete(serre.id); }}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null); }}>
                            ✕
                          </Button>
                        </>
                      ) : (
                        <Button variant="ghost" size="icon-xs" onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(serre.id); }} title="Supprimer">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
