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
} from "@/services/api";

export default function SerresPage() {
  const router = useRouter();
  const [greenhouses, setGreenhouses] = React.useState<Greenhouse[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [editingSerre, setEditingSerre] = React.useState<Greenhouse | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState<CreateGreenhouseData>({
    name: "",
    location: "",
    description: "",
  });

  React.useEffect(() => {
    loadGreenhouses();
  }, []);

  async function loadGreenhouses() {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getGreenhouses();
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
    setFormData({ name: "", location: "", description: "" });
    setSubmitError(null);
    setIsDialogOpen(true);
  }

  function openEditDialog(serre: Greenhouse) {
    setEditingSerre(serre);
    setFormData({
      name: serre.name,
      location: serre.location,
      description: serre.description || "",
    });
    setSubmitError(null);
    setIsDialogOpen(true);
  }

  function closeDialog() {
    setIsDialogOpen(false);
    setEditingSerre(null);
    setFormData({ name: "", location: "", description: "" });
    setSubmitError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      setSubmitError(null);
      
      if (editingSerre) {
        await updateGreenhouse(editingSerre.id, formData);
      } else {
        await createGreenhouse(formData);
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

  if (isLoading) {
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
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Créer une serre
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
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
            <div className="space-y-2">
              <Label htmlFor="name">Nom de la serre</Label>
              <Input
                id="name"
                placeholder="Serre principale"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Localisation</Label>
              <Input
                id="location"
                placeholder="Jardin arrière"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optionnel)</Label>
              <Input
                id="description"
                placeholder="Description de la serre..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            {submitError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Annuler
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Enregistrement...
                  </>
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
              Vous n&apos;avez pas encore de serre enregistrée.
              <br />
              Cliquez sur &quot;Créer une serre&quot; pour commencer.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {greenhouses.map((serre) => (
            <Card key={serre.id} className="relative group cursor-pointer">
              <CardContent
                className="pt-6"
                onClick={() => router.push(`/dashboard/serres/${serre.id}`)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Home className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base">{serre.name}</CardTitle>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
                  <MapPin className="h-4 w-4" />
                  {serre.location}
                </div>
                {serre.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-2">
                    {serre.description}
                  </p>
                )}
                <div className="flex items-center justify-between mt-3">
                  <code className="text-xs bg-muted px-2 py-0.5 rounded font-mono tracking-wider">
                    {serre.pairing_code}
                  </code>
                  <p className="text-xs text-muted-foreground/60">
                    {new Date(serre.created_at).toLocaleDateString("fr-FR")}
                  </p>
                </div>
              </CardContent>
              <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {deleteConfirmId === serre.id ? (
                  <>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(serre.id);
                      }}
                      title="Confirmer la suppression"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(null);
                      }}
                      title="Annuler"
                    >
                      ✕
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditDialog(serre);
                      }}
                      title="Modifier"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(serre.id);
                      }}
                      title="Supprimer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}