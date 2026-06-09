import uuid
import secrets
from django.conf import settings
from django.db import models
from core.models import TimeStampedModel, ActiveModel


class Greenhouse(TimeStampedModel, ActiveModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="greenhouses"
    )
    name = models.CharField(max_length=120)
    location = models.CharField(max_length=255, blank=True, default="")
    description = models.TextField(blank=True, default="")
    pairing_code = models.CharField(max_length=32, unique=True, editable=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "name"],
                name="unique_greenhouse_name_per_owner",
            )
        ]
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.pairing_code:
            self.pairing_code = f"SG-{secrets.token_hex(4).upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.owner.username})"


class SensorDevice(TimeStampedModel, ActiveModel):
    SENSOR_TYPES = {
        "multi_sensor": "Multi Sensor",
        "temperature": "Temperature",
        "ph": "PH",
        "humidity": "Humidity",
        "soil_humidity": "Soil Humidity",
        "luminosity": "Luminosity",
        "gas": "Gas",
        "water_level": "Water Level",
    }

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name="sensors"
    )
    device_id = models.CharField(max_length=100, unique=True)
    sensor_type = models.CharField(max_length=50, choices=sorted(SENSOR_TYPES.items()), default="multi_sensor")
    last_seen_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.device_id} → {self.greenhouse.name}"


class SensorReading(TimeStampedModel):
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name="readings"
    )
    device = models.ForeignKey(
        SensorDevice,
        on_delete=models.CASCADE,
        related_name="readings"
    )

    temperature = models.FloatField(null=True, blank=True)
    ph = models.FloatField(null=True, blank=True)
    humidity = models.BigIntegerField(null=True, blank=True)
    soil_humidity = models.FloatField(null=True, blank=True)
    luminosity = models.BigIntegerField(null=True, blank=True)
    gas_state = models.BooleanField(null=True, blank=True)
    water_level = models.IntegerField(null=True, blank=True)

    raw_payload = models.JSONField(default=dict)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.device.device_id} @ {self.created_at}"


class AutomationRule(TimeStampedModel, ActiveModel):
    METRICS = {
        "temperature": "Température",
        "ph": "pH",
        "humidity": "Humidité air",
        "soil_humidity": "Humidité sol",
        "luminosity": "Luminosité",
        "gas_state": "État gaz",
        "water_level": "Niveau eau",
    }

    OPERATORS = {
        "<": "<",
        "<=": "<=",
        ">": ">",
        ">=": ">=",
        "==": "==",
    }

    ACTIONS = {
        "start_pump": "Start Pump",
        "stop_pump": "Stop Pump",
        "start_fan": "Start Fan",
        "stop_fan": "Stop Fan",
        "turn_light_on": "Turn Light On",
        "turn_light_off": "Turn Light Off",
        "send_alert": "Send Alert",
    }

    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name="automation_rules"
    )
    metric = models.CharField(max_length=50, choices=sorted(METRICS.items()))
    operator = models.CharField(max_length=10, choices=sorted(OPERATORS.items()))
    threshold = models.FloatField()
    action = models.CharField(max_length=50, choices=sorted(ACTIONS.items()))
    cooldown_seconds = models.PositiveIntegerField(default=300)
    last_triggered_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.metric} {self.operator} {self.threshold} → {self.action}"
