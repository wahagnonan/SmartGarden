from rest_framework import serializers


class SensorValueSerializer(serializers.Serializer):
    value = serializers.FloatField()
    unit = serializers.CharField(allow_blank=True)


class GasStateSerializer(serializers.Serializer):
    value = serializers.CharField()


class AerationSerializer(serializers.Serializer):
    status = serializers.CharField()
    reason = serializers.CharField(allow_null=True)


class SensorsSerializer(serializers.Serializer):
    temperature = SensorValueSerializer()
    ph = SensorValueSerializer()
    humidity = SensorValueSerializer()
    soil_humidity = SensorValueSerializer()
    luminosity = SensorValueSerializer()
    gas_state = GasStateSerializer()
    water_level = SensorValueSerializer()


class SimulationDataSerializer(serializers.Serializer):
    timestamp = serializers.CharField()
    sensors = SensorsSerializer()
    aeration = AerationSerializer()


class SimulationHistorySerializer(serializers.Serializer):
    timestamp = serializers.CharField()
    sensors = SensorsSerializer()
    aeration = AerationSerializer()


class SimulationStatusSerializer(serializers.Serializer):
    enabled = serializers.BooleanField()
    message = serializers.CharField()


class SimulationConfigSerializer(serializers.Serializer):
    sensors = serializers.DictField()
    aeration = serializers.DictField()