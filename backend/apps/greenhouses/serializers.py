from rest_framework import serializers

from .models import AutomationRule, Greenhouse, SensorDevice, SensorReading


class GreenhouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Greenhouse
        fields = [
            'id',
            'name',
            'location',
            'description',
            'pairing_code',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'pairing_code', 'created_at', 'updated_at']


class SensorDeviceSerializer(serializers.ModelSerializer):
    greenhouse = serializers.UUIDField(source='greenhouse_id', read_only=True)

    class Meta:
        model = SensorDevice
        fields = [
            'id',
            'greenhouse',
            'device_id',
            'sensor_type',
            'last_seen_at',
            'is_active',
            'created_at',
        ]
        read_only_fields = fields


class PairDeviceSerializer(serializers.Serializer):
    pairing_code = serializers.CharField(max_length=32)
    device_id = serializers.CharField(max_length=100)
    sensor_type = serializers.ChoiceField(
        choices=SensorDevice.SENSOR_TYPES,
        default='multi_sensor',
    )


class SensorReadingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SensorReading
        fields = [
            'id',
            'greenhouse',
            'device',
            'temperature',
            'ph',
            'humidity',
            'soil_humidity',
            'luminosity',
            'gas_state',
            'water_level',
            'raw_payload',
            'created_at',
        ]
        read_only_fields = fields


class AutomationRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AutomationRule
        fields = [
            'id',
            'greenhouse',
            'metric',
            'operator',
            'threshold',
            'action',
            'cooldown_seconds',
            'last_triggered_at',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'last_triggered_at', 'created_at', 'updated_at']

    def validate_greenhouse(self, greenhouse):
        request = self.context['request']
        if greenhouse.owner_id != request.user.id or not greenhouse.is_active:
            raise serializers.ValidationError('Serre introuvable.')
        return greenhouse
