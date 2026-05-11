"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getGreenhouse, ApiError } from "@/services/api";
import { Home, ArrowLeft, MapPin, Loader2, AlertCircle, Thermometer, Droplets, Sun } from "lucide-react";

interface GreenhouseData {
  id: string;
  name: string;
  location: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export default function SerreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const serreId = params.id as string;
  
  const [serre, setSerre] = useState<GreenhouseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSerre() {
      try {
        setIsLoading(true);
        const data = await getGreenhouse(serreId);
        setSerre(data);
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Erreur lors du chargement de la serre");
        }
      } finally {
        setIsLoading(false);
      }
    }
    
    if (serreId) {
      loadSerre();
    }
  }, [serreId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <button className="btn btn-ghost btn-sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Retour
        </button>
        <div className="card bg-base-100 shadow-sm border border-base-200">
          <div className="card-body items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 mb-4 text-error" />
            <p className="text-error">{error}</p>
            <button className="btn btn-primary mt-4" onClick={() => router.push('/dashboard/serres')}>
              Retour aux serres
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost btn-sm" onClick={() => router.push('/dashboard/serres')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Home className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">{serre?.name}</h1>
            </div>
            <div className="flex items-center gap-2 text-sm text-base-content/60 mt-1">
              <MapPin className="h-4 w-4" />
              {serre?.location}
            </div>
          </div>
        </div>
      </div>

      <div className="card bg-base-100 shadow-sm border border-base-200">
        <div className="card-body">
          <h2 className="card-title">Détails de la serre</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mt-4">
            <div className="stat bg-base-200 rounded-lg">
              <div className="stat-figure text-primary">
                <Thermometer className="h-8 w-8" />
              </div>
              <div className="stat-title">Température</div>
              <div className="stat-value text-2xl">--°C</div>
              <div className="stat-desc">En attente de données</div>
            </div>
            <div className="stat bg-base-200 rounded-lg">
              <div className="stat-figure text-primary">
                <Droplets className="h-8 w-8" />
              </div>
              <div className="stat-title">Humidité</div>
              <div className="stat-value text-2xl">--%</div>
              <div className="stat-desc">En attente de données</div>
            </div>
            <div className="stat bg-base-200 rounded-lg">
              <div className="stat-figure text-primary">
                <Sun className="h-8 w-8" />
              </div>
              <div className="stat-title">Luminosité</div>
              <div className="stat-value text-2xl">-- lux</div>
              <div className="stat-desc">En attente de données</div>
            </div>
            <div className="stat bg-base-200 rounded-lg">
              <div className="stat-figure text-primary">
                <Droplets className="h-8 w-8" />
              </div>
              <div className="stat-title">Humidité sol</div>
              <div className="stat-value text-2xl">--%</div>
              <div className="stat-desc">En attente de données</div>
            </div>
          </div>
          
          {serre?.description && (
            <div className="mt-6">
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-base-content/70">{serre.description}</p>
            </div>
          )}
          
          <div className="mt-6 text-sm text-base-content/50">
            <p>Créée le: {serre ? new Date(serre.created_at).toLocaleDateString('fr-FR') : '--'}</p>
            <p>Dernière mise à jour: {serre ? new Date(serre.updated_at).toLocaleDateString('fr-FR') : '--'}</p>
          </div>
        </div>
      </div>

      <div className="card bg-base-100 shadow-sm border border-base-200">
        <div className="card-body">
          <h2 className="card-title">Capteurs</h2>
          <p className="text-base-content/60 mt-2">
            Connectez des capteurs à cette serre pour voir les données en temps réel.
          </p>
          <div className="overflow-x-auto mt-4">
            <table className="table table-zebra">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Type</th>
                  <th>Statut</th>
                  <th>Dernière lecture</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={4} className="text-center text-base-content/50 py-8">
                    Aucun传感器 connecté
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}