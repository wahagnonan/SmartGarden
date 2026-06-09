from django.contrib import admin
from .models import Greenhouse, SensorDevice, SensorReading, AutomationRule


admin.site.register(Greenhouse)
admin.site.register(SensorDevice)
admin.site.register(SensorReading)
admin.site.register(AutomationRule)
