const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type {
  SimulationData,
  SimulationHistoryResponse,
  SimulationStatus,
  SimulationConfig
} from '@/types/simulation';

import {
  SimulationData,
  SimulationHistoryResponse,
  SimulationStatus,
  SimulationConfig
} from '@/types/simulation';

export class SimulationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SimulationError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new SimulationError(error.error || 'Failed to fetch simulation data');
  }
  return response.json();
}

export async function getSimulationData(): Promise<SimulationData> {
  const response = await fetch(`${API_BASE_URL}/api/simulation/data/`);
  return handleResponse<SimulationData>(response);
}

export async function getSimulationHistory(limit: number = 50): Promise<SimulationHistoryResponse> {
  const response = await fetch(`${API_BASE_URL}/api/simulation/history/?limit=${limit}`);
  return handleResponse<SimulationHistoryResponse>(response);
}

export async function getSimulationStatus(): Promise<SimulationStatus> {
  const response = await fetch(`${API_BASE_URL}/api/simulation/status/`);
  return handleResponse<SimulationStatus>(response);
}

export async function setSimulationStatus(enabled: boolean): Promise<SimulationStatus> {
  const response = await fetch(`${API_BASE_URL}/api/simulation/status/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  return handleResponse<SimulationStatus>(response);
}

export async function getSimulationConfig(): Promise<SimulationConfig> {
  const response = await fetch(`${API_BASE_URL}/api/simulation/config/`);
  return handleResponse<SimulationConfig>(response);
}