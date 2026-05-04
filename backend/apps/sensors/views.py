from rest_framework import viewsets
from .models import Sensor, SensorReading
from .serializers import SensorSerializer, SensorReadingSerializer


class SensorViewSet(viewsets.ModelViewSet):
    """ViewSet for sensor management."""
    
    serializer_class = SensorSerializer
    
    def get_queryset(self):
        return Sensor.objects.filter(owner=self.request.user)


class SensorReadingViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for sensor readings."""
    
    serializer_class = SensorReadingSerializer
    
    def get_queryset(self):
        sensor_id = self.kwargs.get('sensor_pk')
        return SensorReading.objects.filter(sensor_id=sensor_id)