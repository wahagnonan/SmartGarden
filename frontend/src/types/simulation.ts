export interface SensorValue {
  value: number;
  unit: string;
}

export interface GasStateValue {
  value: 'normal' | 'attention' | 'danger';
}

export interface AerationStatus {
  status: 'active' | 'inactive';
  reason: string | null;
}

export interface SimulationSensors {
  temperature: SensorValue;
  ph: SensorValue;
  humidity: SensorValue;
  soil_humidity: SensorValue;
  luminosity: SensorValue;
  gas_state: GasStateValue;
  water_level: SensorValue;
}

export interface SimulationData {
  timestamp: string;
  sensors: SimulationSensors;
  aeration: AerationStatus;
}

export interface SimulationHistoryResponse {
  count: number;
  results: SimulationData[];
}

export interface SimulationStatus {
  enabled: boolean;
  message: string;
}

export interface SimulationConfig {
  sensors: Record<string, { min?: number; max?: number; unit?: string; values?: string[]; default?: string; variation?: number }>;
  aeration: Record<string, number | string>;
}

export interface SimulationError {
  error: string;
  enabled: boolean;
}