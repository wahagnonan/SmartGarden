from django.contrib import admin
from .models import IrrigationZone, IrrigationSchedule


@admin.register(IrrigationZone)
class IrrigationZoneAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'owner']
    list_filter = ['is_active']
    search_fields = ['name']


@admin.register(IrrigationSchedule)
class IrrigationScheduleAdmin(admin.ModelAdmin):
    list_display = ['zone', 'start_time', 'duration', 'is_active']
    list_filter = ['is_active']