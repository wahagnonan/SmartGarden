"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useSimulation } from "@/shared/hooks/useSimulation";
import { Thermometer, Droplets, Sun, Wind, Activity, Gauge, Settings } from "lucide-react";

const sensorInfo = [
  { key: 'temperature', name: 'Température', icon: Thermometer, unit: '°C', min: 15, max: 35, desc: 'Température de l\'air ambiant' },
  { key: 'ph', name: 'pH', icon: Gauge, unit: 'pH', min: 5.5, max: 7.5, desc: 'Acidité du sol' },
  { key: 'humidity', name: 'Humidité', icon: Droplets, unit: '%', min: 30, max: 90, desc: 'Humidité relative de l\'air' },
  { key: 'soil_humidity', name: 'Humidité du sol', icon: Droplets, unit: '%', min: 20, max: 80, desc: 'Niveau d\'humidité du sol' },
  { key: 'luminosity', name: 'Luminosité', icon: Sun, unit: 'lux', min: 0, max: 1000, desc: 'Intensité lumineuse' },
  { key: 'gas_state', name: 'État de l\'air', icon: Wind, unit: '', min: 0, max: 2, desc: 'Qualité de l\'air (normal/attention/danger)' },
  { key: 'water_level', name: 'Niveau d\'eau', icon: Activity, unit: '%', min: 0, max: 100, desc: 'Niveau du réservoir d\'eau' },
];

export default function CapteursPage() {
  const { data, isLoading, error, isEnabled } = useSimulation({
    pollingInterval: 30000,
    enabled: true,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'var(--sg-primary)' }}></div>
          <p className="text-muted-foreground">Chargement des capteurs...</p>
        </div>
      </div>
    );
  }

  if (error && !isEnabled) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center p-6 bg-yellow-50 rounded-lg">
          <p className="text-yellow-800">Simulation désactivée</p>
          <p className="text-sm text-yellow-600 mt-2">Activez la simulation pour voir les données.</p>
        </div>
      </div>
    );
  }

  const sensors = data?.sensors;
  const aeration = data?.aeration;

  function getProgress(value: number, min: number, max: number): number {
    return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  }

  function getGasStateValue(state: string): number {
    const states = { 'normal': 0, 'attention': 1, 'danger': 2 };
    return states[state as keyof typeof states] || 0;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sg-primary)' }}>Mes Capteurs</h1>
          <p className="text-muted-foreground"> Surveillance en temps réel de votre jardin</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${isEnabled ? 'bg-green-500' : 'bg-red-500'}`}></span>
          <span className="text-sm text-muted-foreground">
            {isEnabled ? 'En direct' : 'Inactif'}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sensors && sensorInfo.map((sensor) => {
          const value = sensor.key === 'gas_state' 
            ? sensors.gas_state.value 
            : sensors[sensor.key as keyof typeof sensors]?.value;
          
          const displayValue = sensor.key === 'gas_state' 
            ? value 
            : `${value}${sensor.unit}`;
            
          const progress = sensor.key === 'gas_state'
            ? getGasStateValue(sensors.gas_state.value) * 50
            : getProgress(Number(value), sensor.min, sensor.max);

          const Icon = sensor.icon;
          
          return (
            <Card key={sensor.key} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-5 w-5" style={{ color: 'var(--sg-primary)' }} />
                    <CardTitle className="text-sm font-medium">{sensor.name}</CardTitle>
                  </div>
                  <span className={`w-2 h-2 rounded-full ${
                    sensor.key === 'gas_state' 
                      ? sensors.gas_state.value === 'normal' ? 'bg-green-500' 
                        : sensors.gas_state.value === 'attention' ? 'bg-yellow-500' 
                        : 'bg-red-500'
                      : 'bg-green-500'
                  }`}></span>
                </div>
                <CardDescription className="text-xs">{sensor.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold" style={{ color: 'var(--sg-primary)' }}>
                      {displayValue}
                    </span>
                    {sensor.key !== 'gas_state' && (
                      <span className="text-xs text-muted-foreground">
                        Min: {sensor.min} | Max: {sensor.max}
                      </span>
                    )}
                  </div>
                  {sensor.key !== 'gas_state' && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full transition-all"
                        style={{ 
                          width: `${progress}%`,
                          backgroundColor: 'var(--sg-primary)'
                        }}
                      ></div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {/* Aération Card */}
        <Card className="overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wind className="h-5 w-5" style={{ color: 'var(--sg-primary)' }} />
                <CardTitle className="text-sm font-medium">Système d'aération</CardTitle>
              </div>
              <span className={`w-2 h-2 rounded-full ${aeration?.status === 'active' ? 'bg-green-500' : 'bg-gray-400'}`}></span>
            </div>
            <CardDescription className="text-xs">Contrôle automatique de la ventilation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold" style={{ color: 'var(--sg-primary)' }}>
                  {aeration?.status === 'active' ? 'Actif' : 'Inactif'}
                </span>
              </div>
              {aeration?.reason && (
                <p className="text-xs text-muted-foreground">
                  Raison: {aeration.reason}
                </p>
              )}
              <div className="flex items-center gap-2 mt-2">
                <Settings className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  Seuil: Temp &gt; 30°C ou humidité &gt; 80%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {data?.timestamp && (
        <div className="text-center text-sm text-muted-foreground">
          Dernière mise à jour: {new Date(data.timestamp).toLocaleString()}
        </div>
      )}
    </div>
  );
}