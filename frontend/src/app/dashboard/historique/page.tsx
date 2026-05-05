"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSimulationHistory, SimulationData } from "@/services/simulation";
import { Thermometer, Droplets, Sun, Gauge, Activity } from "lucide-react";

export default function HistoriquePage() {
  const [history, setHistory] = useState<SimulationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<string>('temperature');

  useEffect(() => {
    async function fetchHistory() {
      try {
        const data = await getSimulationHistory(50);
        setHistory(data.results.reverse());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
      } finally {
        setIsLoading(false);
      }
    }
    fetchHistory();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'var(--sg-primary)' }}></div>
          <p className="text-muted-foreground">Chargement de l'historique...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center p-6 bg-red-50 rounded-lg">
          <p className="text-red-800">Erreur: {error}</p>
        </div>
      </div>
    );
  }

  const metrics = [
    { key: 'temperature', name: 'Température', unit: '°C', icon: Thermometer },
    { key: 'humidity', name: 'Humidité', unit: '%', icon: Droplets },
    { key: 'soil_humidity', name: 'Humidité du sol', unit: '%', icon: Droplets },
    { key: 'luminosity', name: 'Luminosité', unit: 'lux', icon: Sun },
    { key: 'ph', name: 'pH', unit: '', icon: Gauge },
    { key: 'water_level', name: 'Niveau d\'eau', unit: '%', icon: Activity },
  ];

  const selectedMetricInfo = metrics.find(m => m.key === selectedMetric);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--sg-primary)' }}>Historique des Données</h1>
        <p className="text-muted-foreground">Évolution des capteurs au fil du temps</p>
      </div>

      {/* Metric Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sélectionner une métrique</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <button
                  key={metric.key}
                  onClick={() => setSelectedMetric(metric.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    selectedMetric === metric.key
                      ? 'text-white'
                      : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                  style={selectedMetric === metric.key ? { backgroundColor: 'var(--sg-primary)' } : {}}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-sm">{metric.name}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Chart Representation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {selectedMetricInfo?.name} - 50 dernières lectures
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-end gap-1">
            {history.slice(-50).map((record, index) => {
              const value = record.sensors[selectedMetric as keyof typeof record.sensors]?.value;
              const maxVal = selectedMetric === 'luminosity' ? 1000 : selectedMetric === 'ph' ? 10 : 100;
              const height = Math.max(5, (Number(value) / maxVal) * 100);
              
              return (
                <div
                  key={index}
                  className="flex-1 rounded-t transition-all hover:opacity-80"
                  style={{
                    height: `${height}%`,
                    backgroundColor: 'var(--sg-primary)',
                  }}
                  title={`${new Date(record.timestamp).toLocaleTimeString()}: ${value}${selectedMetricInfo?.unit || ''}`}
                ></div>
              );
            })}
          </div>
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            <span>Il y a 50 lectures</span>
            <span>Maintenant</span>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Données détaillées</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2">Horodatage</th>
                  <th className="text-right py-2 px-2">Temp.</th>
                  <th className="text-right py-2 px-2">Hum.</th>
                  <th className="text-right py-2 px-2">Hum. Sol</th>
                  <th className="text-right py-2 px-2">Lum.</th>
                  <th className="text-right py-2 px-2">pH</th>
                  <th className="text-right py-2 px-2">Eau</th>
                  <th className="text-right py-2 px-2">Aération</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(-20).reverse().map((record, index) => (
                  <tr key={index} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-2 text-muted-foreground">
                      {new Date(record.timestamp).toLocaleString()}
                    </td>
                    <td className="text-right py-2 px-2">
                      {record.sensors.temperature.value}°C
                    </td>
                    <td className="text-right py-2 px-2">
                      {record.sensors.humidity.value}%
                    </td>
                    <td className="text-right py-2 px-2">
                      {record.sensors.soil_humidity.value}%
                    </td>
                    <td className="text-right py-2 px-2">
                      {record.sensors.luminosity.value} lux
                    </td>
                    <td className="text-right py-2 px-2">
                      {record.sensors.ph.value}
                    </td>
                    <td className="text-right py-2 px-2">
                      {record.sensors.water_level.value}%
                    </td>
                    <td className="text-right py-2 px-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        record.aeration.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {record.aeration.status === 'active' ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="text-center text-sm text-muted-foreground">
        Total des enregistrements: {history.length}
      </div>
    </div>
  );
}