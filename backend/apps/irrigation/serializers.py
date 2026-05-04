from rest_framework import serializers
from .models import IrrigationZone, IrrigationSchedule


class IrrigationZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = IrrigationZone
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class IrrigationScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = IrrigationSchedule
        fields = '__all__'