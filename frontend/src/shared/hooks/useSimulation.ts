"use client";

import { useState, useEffect, useCallback } from 'react';
import { SimulationData, SimulationError } from '@/types/simulation';
import { getSimulationData, getSimulationStatus, setSimulationStatus } from '@/services/simulation';

const DEFAULT_POLLING_INTERVAL = 30000; // 30 seconds

interface UseSimulationOptions {
  pollingInterval?: number;
  enabled?: boolean;
}

interface UseSimulationResult {
  data: SimulationData | null;
  isLoading: boolean;
  error: string | null;
  isEnabled: boolean;
  refetch: () => Promise<void>;
  toggleSimulation: (enabled: boolean) => Promise<void>;
}

export function useSimulation(options: UseSimulationOptions = {}): UseSimulationResult {
  const { pollingInterval = DEFAULT_POLLING_INTERVAL, enabled = true } = options;
  
  const [data, setData] = useState<SimulationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEnabled, setIsEnabled] = useState(true);

  const fetchData = useCallback(async () => {
    if (!enabled || !isEnabled) {
      setIsLoading(false);
      return;
    }
    
    try {
      const status = await getSimulationStatus();
      setIsEnabled(status.enabled);
      
      if (!status.enabled) {
        setError('La simulation est désactivée');
        setIsLoading(false);
        return;
      }
      
      const simulationData = await getSimulationData();
      setData(simulationData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement des données');
    } finally {
      setIsLoading(false);
    }
  }, [enabled, isEnabled]);

  const toggleSimulation = useCallback(async (newEnabled: boolean) => {
    try {
      await setSimulationStatus(newEnabled);
      setIsEnabled(newEnabled);
      if (newEnabled) {
        await fetchData();
      } else {
        setData(null);
        setError('La simulation est désactivée');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du changement de statut');
    }
  }, [fetchData]);

  useEffect(() => {
    fetchData();
    
    if (!enabled || !isEnabled) return;
    
    const interval = setInterval(fetchData, pollingInterval);
    
    return () => clearInterval(interval);
  }, [fetchData, pollingInterval, enabled, isEnabled]);

  return {
    data,
    isLoading,
    error,
    isEnabled,
    refetch: fetchData,
    toggleSimulation,
  };
}