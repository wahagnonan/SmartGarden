from rest_framework import serializers
from .models import Greenhouse, SensorDevice, SensorReading, AutomationRule


class GreenhouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Greenhouse
        fields = ["id", "name", "location", "description", "pairing_code", "is_active", "created_at", "updated_at"]
        read_only_fields = ["id", "pairing_code", "created_at", "updated_at"]


class SensorDeviceSerializer(serializers.ModelSerializer):
    class Meta:
        model = SensorDevice
        fields = ["id", "device_id", "sensor_type", "last_seen_at", "is_active", "created_at"]
        read_only_fields = ["id", "last_seen_at", "created_at"]


class PairDeviceSerializer(serializers.Serializer):
    pairing_code = serializers.CharField(max_length=32)
    device_id = serializers.CharField(max_length=100)
    sensor_type = serializers.ChoiceField(choices=list(SensorDevice.SENSOR_TYPES.keys()), default="multi_sensor")


class SensorReadingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SensorReading
        fields = "__all__"
        read_only_fields = ["id", "created_at"]


class AutomationRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AutomationRule
        fields = ["id", "metric", "operator", "threshold", "action", "is_active", "created_at"]
        read_only_fields = ["id", "created_at"]
