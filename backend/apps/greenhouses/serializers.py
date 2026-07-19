from rest_framework import serializers

from .models import Alert, AutomationRule, Culture, Equipment, EquipmentSchedule, Greenhouse, SensorDevice, SensorReading


class GreenhouseSerializer(serializers.ModelSerializer):
    greenhouse_type_display = serializers.CharField(source='get_greenhouse_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Greenhouse
        fields = [
            'id',
            'name',
            'greenhouse_type',
            'greenhouse_type_display',
            'status',
            'status_display',
            'surface',
            'city',
            'country',
            'location',
            'description',
            'pairing_code',
            'equipment_states',
            'auto_mode',
            'temp_min',
            'temp_max',
            'humidity_min',
            'humidity_max',
            'soil_humidity_min',
            'soil_humidity_max',
            'light_hours_per_day',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'pairing_code', 'created_at', 'updated_at', 'greenhouse_type_display', 'status_display', 'equipment_states']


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
    cooldown_minutes = serializers.ReadOnlyField()

    class Meta:
        model = AutomationRule
        fields = [
            'id',
            'greenhouse',
            'name',
            'description',
            'metric',
            'operator',
            'threshold',
            'action',
            'trigger_type',
            'trigger_conditions',
            'action_type',
            'action_config',
            'cooldown_seconds',
            'cooldown_minutes',
            'trigger_count',
            'last_triggered_at',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'trigger_count', 'last_triggered_at', 'created_at', 'updated_at']

    def validate_greenhouse(self, greenhouse):
        request = self.context['request']
        if greenhouse.owner_id != request.user.id or not greenhouse.is_active:
            raise serializers.ValidationError('Serre introuvable.')
        return greenhouse


class CultureSerializer(serializers.ModelSerializer):
    greenhouse_name = serializers.CharField(source='greenhouse.name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = Culture
        fields = [
            'id',
            'greenhouse',
            'greenhouse_name',
            'name',
            'variety',
            'category',
            'category_display',
            'zone',
            'quantity',
            'health_score',
            'notes',
            'planted_at',
            'estimated_harvest_date',
            'status',
            'status_display',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'greenhouse_name', 'status_display', 'category_display']


class GreenhouseWithReadingSerializer(serializers.ModelSerializer):
    latest_reading = serializers.SerializerMethodField()
    greenhouse_type_display = serializers.CharField(source='get_greenhouse_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Greenhouse
        fields = [
            'id',
            'name',
            'greenhouse_type',
            'greenhouse_type_display',
            'status',
            'status_display',
            'surface',
            'city',
            'country',
            'location',
            'is_active',
            'latest_reading',
        ]

    def get_latest_reading(self, obj):
        readings = getattr(obj, '_latest', None)
        reading = readings[0] if readings else obj.readings.order_by('-created_at').first()
        if reading:
            return {
                'temperature': reading.temperature,
                'humidity': reading.humidity,
                'soil_humidity': reading.soil_humidity,
                'luminosity': reading.luminosity,
                'created_at': reading.created_at,
            }
        return None


class DashboardStatsSerializer(serializers.Serializer):
    active_greenhouses = serializers.IntegerField()
    cultures_en_cours = serializers.IntegerField()
    alertes_critiques = serializers.IntegerField()
    automatisations_actives = serializers.IntegerField()
    greenhouses = GreenhouseWithReadingSerializer(many=True)
    upcoming_harvests = CultureSerializer(many=True)
    recent_readings = SensorReadingSerializer(many=True)
    active_alerts = serializers.ListField(child=serializers.DictField())


class EquipmentScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = EquipmentSchedule
        fields = [
            'id',
            'equipment',
            'day_of_week',
            'start_time',
            'end_time',
            'intensity',
        ]
        read_only_fields = ['id']


class EquipmentSerializer(serializers.ModelSerializer):
    schedules = EquipmentScheduleSerializer(many=True, read_only=True)
    greenhouse_name = serializers.CharField(source='greenhouse.name', read_only=True)
    equipment_type_display = serializers.CharField(source='get_equipment_type_display', read_only=True)
    mode_display = serializers.CharField(source='get_mode_display', read_only=True)

    class Meta:
        model = Equipment
        fields = [
            'id',
            'greenhouse',
            'greenhouse_name',
            'name',
            'equipment_type',
            'equipment_type_display',
            'mode',
            'mode_display',
            'intensity',
            'is_on',
            'schedules',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'greenhouse_name', 'equipment_type_display', 'mode_display', 'schedules']


class AlertSerializer(serializers.ModelSerializer):
    greenhouse_name = serializers.CharField(source='greenhouse.name', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    alert_type_display = serializers.CharField(source='get_alert_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Alert
        fields = [
            'id',
            'greenhouse',
            'greenhouse_name',
            'severity',
            'severity_display',
            'alert_type',
            'alert_type_display',
            'title',
            'message',
            'metric',
            'measured_value',
            'threshold_value',
            'operator',
            'status',
            'status_display',
            'auto_action',
            'resolved_at',
            'resolved_by',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'greenhouse_name', 'severity_display', 'alert_type_display', 'status_display']
