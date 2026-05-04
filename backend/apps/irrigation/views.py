from rest_framework import viewsets
from .models import IrrigationZone, IrrigationSchedule
from .serializers import IrrigationZoneSerializer, IrrigationScheduleSerializer


class IrrigationZoneViewSet(viewsets.ModelViewSet):
    """ViewSet for irrigation zone management."""
    
    serializer_class = IrrigationZoneSerializer
    
    def get_queryset(self):
        return IrrigationZone.objects.filter(owner=self.request.user)


class IrrigationScheduleViewSet(viewsets.ModelViewSet):
    """ViewSet for irrigation schedule management."""
    
    serializer_class = IrrigationScheduleSerializer
    
    def get_queryset(self):
        return IrrigationSchedule.objects.filter(zone__owner=self.request.user)