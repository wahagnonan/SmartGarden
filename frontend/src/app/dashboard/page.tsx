"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { ChartCard, SimpleBarChart } from "@/components/dashboard/ChartCard";
import { DeviceCard } from "@/components/dashboard/DeviceCard";
import { useSimulation } from "@/shared/hooks/useSimulation";
import { Thermometer, Droplets, Sun, Wind, Activity, Gauge, LucideIcon } from "lucide-react";

interface SensorDevice {
  name: string;
  value: string;
  icon: LucideIcon;
}

export default function DashboardPage() {
  const { data, isLoading, error, isEnabled } = useSimulation({
    pollingInterval: 30000,
    enabled: true,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'var(--sg-primary)' }}></div>
          <p className="text-muted-foreground">Chargement des données...</p>
        </div>
      </div>
    );
  }

  if (error && !isEnabled) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center p-6 bg-yellow-50 rounded-lg">
          <p className="text-yellow-800">Simulation désactivée</p>
          <p className="text-sm text-yellow-600 mt-2">Activez la simulation depuis le backend pour voir les données.</p>
        </div>
      </div>
    );
  }

  const sensors = data?.sensors;
  const aeration = data?.aeration;

  return (
    <div className="space-y-6">
      {/* Stats Cards - Simulation Data */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Température"
          value={sensors ? `${sensors.temperature.value}°C` : "--"}
          icon={Thermometer}
          trend={isEnabled ? "En direct" : "Inactif"}
          trendUp={true}
        />
        <StatsCard
          title="Humidité"
          value={sensors ? `${sensors.humidity.value}%` : "--"}
          icon={Droplets}
          trend={isEnabled ? "En direct" : "Inactif"}
          trendUp={true}
        />
        <StatsCard
          title="Luminosité"
          value={sensors ? `${sensors.luminosity.value} lux` : "--"}
          icon={Sun}
          trend={isEnabled ? "En direct" : "Inactif"}
          trendUp={true}
        />
        <StatsCard
          title="pH du sol"
          value={sensors ? `${sensors.ph.value}` : "--"}
          icon={Gauge}
          trend={isEnabled ? "En direct" : "Inactif"}
          trendUp={true}
        />
      </div>

      {/* Additional Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatsCard
          title="Humidité du sol"
          value={sensors ? `${sensors.soil_humidity.value}%` : "--"}
          icon={Droplets}
          trend={isEnabled ? "En direct" : "Inactif"}
          trendUp={true}
        />
        <StatsCard
          title="Niveau d'eau"
          value={sensors ? `${sensors.water_level.value}%` : "--"}
          icon={Activity}
          trend={isEnabled ? "En direct" : "Inactif"}
          trendUp={sensors ? sensors.water_level.value > 50 : false}
        />
        <StatsCard
          title="Aération"
          value={aeration ? aeration.status === 'active' ? 'Active' : 'Inactive' : "--"}
          icon={Wind}
          trend={aeration?.reason || (isEnabled ? "En direct" : "Inactif")}
          trendUp={aeration ? aeration.status === 'active' : false}
        />
      </div>

      {/* Gas State Alert */}
      {sensors && sensors.gas_state.value !== 'normal' && (
        <Card className={`border-l-4 ${sensors.gas_state.value === 'danger' ? 'border-l-red-500 bg-red-50' : 'border-l-yellow-500 bg-yellow-50'}`}>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Activity className={`h-5 w-5 ${sensors.gas_state.value === 'danger' ? 'text-red-600' : 'text-yellow-600'}`} />
              <div>
                <p className={`font-medium ${sensors.gas_state.value === 'danger' ? 'text-red-800' : 'text-yellow-800'}`}>
                  Alerte: État de l&apos;air - {sensors.gas_state.value.toUpperCase()}
                </p>
                <p className="text-sm text-muted-foreground">
                  Surveillez la ventilation de votre espace de culture.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Chart */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <ChartCard title="Historique Température (7 jours)" className="col-span-4">
          <SimpleBarChart />
        </ChartCard>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle className="text-base font-medium">État des Capteurs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {sensors && [
                { label: 'Température', value: `${sensors.temperature.value}${sensors.temperature.unit}`, status: 'normal' },
                { label: 'pH', value: sensors.ph.value, status: 'normal' },
                { label: 'Humidité', value: `${sensors.humidity.value}%`, status: 'normal' },
                { label: 'Humidité sol', value: `${sensors.soil_humidity.value}%`, status: 'normal' },
                { label: 'Luminosité', value: `${sensors.luminosity.value} lux`, status: 'normal' },
                { label: 'Niveau eau', value: `${sensors.water_level.value}%`, status: sensors.water_level.value < 30 ? 'warning' : 'normal' },
                { label: 'Aération', value: aeration?.status || '--', status: aeration?.status === 'active' ? 'active' : 'normal' },
              ].map((sensor, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: 'var(--sg-text)' }}>{sensor.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{sensor.value}</span>
                    <span className={`w-2 h-2 rounded-full ${sensor.status === 'normal' ? 'bg-green-500' : sensor.status === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'}`}></span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sensors Grid - Using simulation data */}
      <div>
        <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--sg-text)' }}>
          Capteurs en Temps Réel
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {sensors && [
            { name: 'Température', value: `${sensors.temperature.value}${sensors.temperature.unit}`, icon: Thermometer },
            { name: 'Humidité', value: `${sensors.humidity.value}%`, icon: Droplets },
            { name: 'Luminosité', value: `${sensors.luminosity.value} lux`, icon: Sun },
            { name: 'pH', value: String(sensors.ph.value), icon: Gauge },
            { name: 'Humidité Sol', value: `${sensors.soil_humidity.value}%`, icon: Droplets },
            { name: 'Niveau Eau', value: `${sensors.water_level.value}%`, icon: Activity },
            { name: 'Aération', value: aeration?.status === 'active' ? 'Actif' : 'Inactif', icon: Wind },
            { name: 'État Air', value: sensors.gas_state.value, icon: Activity },
          ].map((device: SensorDevice, index) => (
            <DeviceCard
              key={index}
              name={device.name}
              value={device.value}
              status={index < 5 ? "online" : device.name === 'État Air' ? sensors.gas_state.value as "online" | "offline" | "warning" : (device.name === 'Aération' && aeration?.status === 'active') ? "online" : "offline"}
              lastUpdate={data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : "--"}
              icon={device.icon}
            />
          ))}
        </div>
      </div>
    </div>
  );
}