from django.db import models
from apps.users.models import User
from apps.sensors.models import Sensor


class IrrigationZone(models.Model):
    """Model representing an irrigation zone."""
    
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    sensors = models.ManyToManyField(Sensor, related_name='irrigation_zones')
    is_active = models.BooleanField(default=True)
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='irrigation_zones')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['name']
    
    def __str__(self):
        return self.name


class IrrigationSchedule(models.Model):
    """Model representing an irrigation schedule."""
    
    zone = models.ForeignKey(IrrigationZone, on_delete=models.CASCADE, related_name='schedules')
    start_time = models.TimeField()
    duration = models.IntegerField(help_text="Duration in minutes")
    days = models.JSONField(default=list, help_text="Days of week as [0,1,2,3,4,5,6]")
    is_active = models.BooleanField(default=True)
    last_run = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['start_time']
    
    def __str__(self):
        return f"{self.zone.name} - {self.start_time}"