from django.contrib import admin

from .models import AutomationRule, Greenhouse, SensorDevice, SensorReading


admin.site.register(Greenhouse)
admin.site.register(SensorDevice)
admin.site.register(SensorReading)
admin.site.register(AutomationRule)
