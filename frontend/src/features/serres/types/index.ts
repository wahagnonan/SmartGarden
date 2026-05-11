export interface Serre {
  id: string;
  name: string;
  location: string;
  description: string;
  owner: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSerreData {
  name: string;
  location: string;
  description?: string;
}

export interface UpdateSerreData {
  name?: string;
  location?: string;
  description?: string;
}

export interface Sensor {
  id: string;
  name: string;
  sensor_type: "temperature" | "humidity" | "soil_moisture" | "light";
  value: number;
  unit: string;
  location: string;
  owner: string;
  serre: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
