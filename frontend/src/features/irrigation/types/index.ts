export interface IrrigationZone {
  id: string;
  name: string;
  sensorIds: string[];
  isActive: boolean;
  schedule: IrrigationSchedule;
}

export interface IrrigationSchedule {
  startTime: string;
  duration: number;
  days: number[];
}

export interface IrrigationState {
  zones: IrrigationZone[];
  isLoading: boolean;
  error: string | null;
}