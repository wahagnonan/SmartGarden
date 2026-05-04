export interface Sensor {
  id: string;
  name: string;
  type: "temperature" | "humidity" | "soil_moisture" | "light";
  value: number;
  unit: string;
  location: string;
  lastUpdated: Date;
}

export interface SensorReading {
  sensorId: string;
  value: number;
  timestamp: Date;
}