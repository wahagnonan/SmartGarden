"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { ChartCard, SimpleBarChart } from "@/components/dashboard/ChartCard";
import { DeviceCard } from "@/components/dashboard/DeviceCard";
import { mockDevices } from "@/data/mockDevices";
import { Thermometer, Droplets, Sun, Power } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Temperature"
          value="24°C"
          icon={Thermometer}
          trend="+2.1%"
          trendUp={true}
        />
        <StatsCard
          title="Humidite"
          value="65%"
          icon={Droplets}
          trend="+5%"
          trendUp={true}
        />
        <StatsCard
          title="Luminosite"
          value="450 lux"
          icon={Sun}
          trend="-10%"
          trendUp={false}
        />
        <StatsCard
          title="Etat Pompe"
          value="ON"
          icon={Power}
          trend="Actif"
          trendUp={true}
        />
      </div>

      {/* Chart */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <ChartCard title="Historique Temperature (7 jours)" className="col-span-4">
          <SimpleBarChart />
        </ChartCard>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle className="text-base font-medium">Activite Recente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { time: "Il y a 2 min", action: "Temperature: 24°C" },
                { time: "Il y a 5 min", action: "Humidite: 65%" },
                { time: "Il y a 10 min", action: "Pompe: Activee" },
                { time: "Il y a 15 min", action: "Temperature: 23°C" },
                { time: "Il y a 20 min", action: "Lumiere: Eteinte" },
              ].map((activity, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: 'var(--sg-text)' }}>{activity.action}</span>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Devices */}
      <div>
        <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--sg-text)' }}>
          Mes Capteurs
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {mockDevices.map((device) => (
            <DeviceCard
              key={device.id}
              name={device.name}
              value={device.value}
              status={device.status}
              lastUpdate={device.lastUpdate}
              icon={
                device.name.includes("Temperature")
                  ? Thermometer
                  : device.name.includes("Humidite")
                  ? Droplets
                  : device.name.includes("Pompe")
                  ? Power
                  : Sun
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}