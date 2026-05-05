import random
import math
from datetime import datetime, timedelta
from typing import Dict, Any, Optional
from dataclasses import dataclass


@dataclass
class SensorConfig:
    min_val: float
    max_val: float
    unit: str
    variation_speed: float = 0.1  # How fast the value changes


class SimulationConfig:
    """Configuration for simulation parameters."""
    
    SENSORS = {
        'temperature': {'min': 15, 'max': 35, 'unit': '°C', 'variation': 0.05},
        'ph': {'min': 5.5, 'max': 7.5, 'unit': 'pH', 'variation': 0.01},
        'humidity': {'min': 30, 'max': 90, 'unit': '%', 'variation': 0.1},
        'soil_humidity': {'min': 20, 'max': 80, 'unit': '%', 'variation': 0.05},
        'luminosity': {'min': 0, 'max': 1000, 'unit': 'lux', 'variation': 1.0},
        'gas_state': {'values': ['normal', 'attention', 'danger'], 'default': 'normal'},
        'water_level': {'min': 0, 'max': 100, 'unit': '%', 'variation': 0.02},
    }
    
    AERATION = {
        'temp_threshold': 30,
        'gas_warning': 'attention',
        'humidity_threshold': 80,
    }
    
    HISTORY_LIMIT = 100  # Max historical records to keep


class AerationState:
    def __init__(self):
        self.status: str = 'inactive'
        self.reason: Optional[str] = None
    
    def update(self, temperature: float, gas_state: str, humidity: float):
        reasons = []
        
        if temperature > SimulationConfig.AERATION['temp_threshold']:
            reasons.append(f"Température élevée ({temperature:.1f}°C)")
        
        if gas_state in ['attention', 'danger']:
            reasons.append(f"État de l'air: {gas_state}")
        
        if humidity > SimulationConfig.AERATION['humidity_threshold']:
            reasons.append(f"Humidité élevée ({humidity}%)")
        
        if reasons:
            self.status = 'active'
            self.reason = ' | '.join(reasons)
        else:
            self.status = 'inactive'
            self.reason = None


class SensorSimulation:
    """Generator for simulated sensor data."""
    
    def __init__(self):
        self.config = SimulationConfig()
        self.current_values: Dict[str, float] = {}
        self.gas_state = 'normal'
        self._initialize_values()
    
    def _initialize_values(self):
        """Initialize with random values within range."""
        for sensor, cfg in self.config.SENSORS.items():
            if 'values' in cfg:
                self.gas_state = cfg['default']
            else:
                self.current_values[sensor] = random.uniform(cfg['min'], cfg['max'])
    
    def _get_time_factor(self) -> float:
        """Get time-based factor for luminosity (day/night cycle)."""
        hour = datetime.now().hour
        if 6 <= hour < 20:
            return math.sin((hour - 6) / 14 * math.pi)
        return 0
    
    def _generate_luminosity(self) -> float:
        """Generate luminosity based on time of day."""
        base = self._get_time_factor()
        cfg = self.config.SENSORS['luminosity']
        return base * cfg['max'] + random.uniform(-50, 50)
    
    def _generate_gas_state(self, temperature: float, humidity: float) -> str:
        """Generate gas state based on conditions."""
        if temperature > 32 or humidity > 85:
            return 'danger'
        elif temperature > 28 or humidity > 75:
            return 'attention'
        return 'normal'
    
    def _update_values(self):
        """Update current values with small variations."""
        for sensor, cfg in self.config.SENSORS.items():
            if sensor == 'luminosity':
                self.current_values[sensor] = self._generate_luminosity()
            elif sensor == 'gas_state':
                self.gas_state = self._generate_gas_state(
                    self.current_values.get('temperature', 25),
                    self.current_values.get('humidity', 50)
                )
            elif sensor == 'water_level':
                self.current_values[sensor] = max(
                    cfg['min'],
                    self.current_values[sensor] - random.uniform(0, cfg['variation'])
                )
            else:
                variation = random.uniform(-cfg['variation'], cfg['variation'])
                self.current_values[sensor] = max(
                    cfg['min'], min(cfg['max'], self.current_values[sensor] + variation)
                )
    
    def generate(self) -> Dict[str, Any]:
        """Generate a complete set of simulated data."""
        self._update_values()
        
        aeration = AerationState()
        aeration.update(
            self.current_values.get('temperature', 25),
            self.gas_state,
            self.current_values.get('humidity', 50)
        )
        
        result = {
            'timestamp': datetime.now().isoformat() + 'Z',
            'sensors': {
                'temperature': {
                    'value': round(self.current_values.get('temperature', 25), 1),
                    'unit': self.config.SENSORS['temperature']['unit']
                },
                'ph': {
                    'value': round(self.current_values.get('ph', 6.5), 1),
                    'unit': self.config.SENSORS['ph']['unit']
                },
                'humidity': {
                    'value': round(self.current_values.get('humidity', 50), 0),
                    'unit': self.config.SENSORS['humidity']['unit']
                },
                'soil_humidity': {
                    'value': round(self.current_values.get('soil_humidity', 40), 0),
                    'unit': self.config.SENSORS['soil_humidity']['unit']
                },
                'luminosity': {
                    'value': round(max(0, self.current_values.get('luminosity', 500)), 0),
                    'unit': self.config.SENSORS['luminosity']['unit']
                },
                'gas_state': {
                    'value': self.gas_state
                },
                'water_level': {
                    'value': round(self.current_values.get('water_level', 50), 0),
                    'unit': self.config.SENSORS['water_level']['unit']
                }
            },
            'aeration': {
                'status': aeration.status,
                'reason': aeration.reason
            }
        }
        
        return result


class SimulationHistory:
    """Manages historical simulation data."""
    
    def __init__(self, max_records: int = 100):
        self.max_records = max_records
        self.history: list = []
    
    def add(self, data: Dict[str, Any]):
        """Add a new record to history."""
        self.history.append(data)
        if len(self.history) > self.max_records:
            self.history.pop(0)
    
    def get_history(self, limit: int = 50) -> list:
        """Get historical records."""
        return self.history[-limit:]
    
    def clear(self):
        """Clear all history."""
        self.history = []


_simulation_instance = None
_history_instance = None
_enabled = True


def get_simulation() -> SensorSimulation:
    """Get or create the simulation instance."""
    global _simulation_instance
    if _simulation_instance is None:
        _simulation_instance = SensorSimulation()
    return _simulation_instance


def get_history() -> SimulationHistory:
    """Get or create the history instance."""
    global _history_instance
    if _history_instance is None:
        _history_instance = SimulationHistory()
    return _history_instance


def set_simulation_enabled(enabled: bool):
    """Enable or disable simulation."""
    global _enabled
    _enabled = enabled


def is_simulation_enabled() -> bool:
    """Check if simulation is enabled."""
    return _enabled