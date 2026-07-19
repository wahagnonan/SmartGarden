from django.contrib import admin

from .models import Alert, AutomationRule, Culture, Equipment, EquipmentSchedule, Greenhouse, SensorDevice, SensorReading


@admin.register(Greenhouse)
class GreenhouseAdmin(admin.ModelAdmin):
    list_display = ['name', 'status', 'greenhouse_type', 'city', 'country', 'owner']
    list_filter = ['status', 'greenhouse_type']
    search_fields = ['name', 'city', 'country']


@admin.register(SensorDevice)
class SensorDeviceAdmin(admin.ModelAdmin):
    list_display = ['device_id', 'sensor_type', 'greenhouse', 'last_seen_at']
    list_filter = ['sensor_type']


@admin.register(SensorReading)
class SensorReadingAdmin(admin.ModelAdmin):
    list_display = ['device', 'greenhouse', 'temperature', 'humidity', 'created_at']
    list_filter = ['greenhouse']


@admin.register(AutomationRule)
class AutomationRuleAdmin(admin.ModelAdmin):
    list_display = ['name', 'metric', 'operator', 'threshold', 'action', 'trigger_type', 'trigger_count', 'greenhouse']
    list_filter = ['trigger_type', 'action_type']


@admin.register(Culture)
class CultureAdmin(admin.ModelAdmin):
    list_display = ['name', 'variety', 'category', 'status', 'health_score', 'zone', 'greenhouse', 'planted_at', 'estimated_harvest_date']
    list_filter = ['status', 'category']


@admin.register(Equipment)
class EquipmentAdmin(admin.ModelAdmin):
    list_display = ['name', 'equipment_type', 'mode', 'is_on', 'greenhouse']
    list_filter = ['equipment_type', 'mode']


@admin.register(EquipmentSchedule)
class EquipmentScheduleAdmin(admin.ModelAdmin):
    list_display = ['equipment', 'day_of_week', 'start_time', 'end_time', 'intensity']


@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):
    list_display = ['title', 'severity', 'alert_type', 'status', 'greenhouse', 'created_at']
    list_filter = ['severity', 'status', 'alert_type']
