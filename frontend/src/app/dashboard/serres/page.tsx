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
    } catch (err) {
      setError("Erreur lors de la suppression");
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-base-content/60">Chargement des serres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mes Serres</h1>
          <p className="text-sm text-base-content/60 mt-1">
            {greenhouses.length} serre{greenhouses.length !== 1 ? 's' : ''} enregistrée{greenhouses.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Créer une serre
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      )}

      {isDialogOpen && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">
              {editingSerre ? 'Modifier la serre' : 'Créer une nouvelle serre'}
            </h3>
            <p className="text-sm text-base-content/60 py-2">
              {editingSerre
                ? 'Modifiez les informations de votre serre.'
                : 'Ajoutez une nouvelle serre à votre jardin.'}
            </p>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-medium">Nom de la serre</span>
                </label>
                <input
                  type="text"
                  placeholder="Serre principale"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input input-bordered"
                  required
                />
              </div>
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-medium">Localisation</span>
                </label>
                <input
                  type="text"
                  placeholder="Jardin arrière"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="input input-bordered"
                  required
                />
              </div>
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-medium">Description (optionnel)</span>
                </label>
                <input
                  type="text"
                  placeholder="Description de la serre..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input input-bordered"
                />
              </div>
              {submitError && (
                <div className="alert alert-error text-sm">
                  <AlertCircle className="h-4 w-4" />
                  <span>{submitError}</span>
                </div>
              )}
              <div className="modal-action">
                <button type="button" className="btn btn-ghost" onClick={closeDialog}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Enregistrement...
                    </>
                  ) : (
                    editingSerre ? 'Enregistrer' : 'Créer'
                  )}
                </button>
              </div>
            </form>
          </div>
          <div className="modal-backdrop" onClick={closeDialog}></div>
        </div>
      )}

      {greenhouses.length === 0 ? (
        <div className="card bg-base-100 shadow-sm border border-base-200">
          <div className="card-body items-center justify-center py-12">
            <Home className="h-12 w-12 mb-4 text-primary" />
            <h2 className="card-title text-lg">Aucune serre</h2>
            <p className="text-center text-base-content/60 mb-4">
              Vous n&apos;avez pas encore de serre enregistrée.
              <br />
              Cliquez sur &quot;Créer une serre&quot; pour commencer.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {greenhouses.map((serre) => (
            <div key={serre.id} className="card bg-base-100 shadow-sm border border-base-200 relative group">
              <div 
                className="card-body cursor-pointer"
                onClick={() => router.push(`/dashboard/serres/${serre.id}`)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Home className="h-5 w-5 text-primary" />
                    <h3 className="card-title text-base">{serre.name}</h3>
                  </div>
                  <ChevronRight className="h-4 w-4 text-base-content/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="flex items-center gap-2 text-sm text-base-content/60 mt-2">
                  <MapPin className="h-4 w-4" />
                  {serre.location}
                </div>
                {serre.description && (
                  <p className="text-sm text-base-content/60 line-clamp-2 mt-2">
                    {serre.description}
                  </p>
                )}
                <p className="text-xs text-base-content/40 mt-3">
                  Créée le {new Date(serre.created_at).toLocaleDateString('fr-FR')}
                </p>
              </div>
              <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {deleteConfirmId === serre.id ? (
                  <>
                    <button
                      className="btn btn-xs btn-error"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(serre.id);
                      }}
                      title="Confirmer la suppression"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <button
                      className="btn btn-xs btn-ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(null);
                      }}
                      title="Annuler"
                    >
                      ✕
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="btn btn-xs btn-ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditDialog(serre);
                      }}
                      title="Modifier"
                    >
                      <Edit className="h-3 w-3" />
                    </button>
                    <button
                      className="btn btn-xs btn-ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(serre.id);
                      }}
                      title="Supprimer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}