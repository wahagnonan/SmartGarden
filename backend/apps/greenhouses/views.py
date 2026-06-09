from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Greenhouse, SensorDevice, SensorReading, AutomationRule
from .serializers import (
    GreenhouseSerializer,
    SensorDeviceSerializer,
    SensorReadingSerializer,
    AutomationRuleSerializer,
    PairDeviceSerializer,
)


class GreenhouseViewSet(viewsets.ModelViewSet):
    serializer_class = GreenhouseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Greenhouse.objects.filter(owner=self.request.user, is_active=True)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class SensorDeviceViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SensorDeviceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SensorDevice.objects.filter(
            greenhouse__owner=self.request.user,
            greenhouse__is_active=True,
            is_active=True,
        )


class SensorReadingViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SensorReadingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SensorReading.objects.filter(
            greenhouse__owner=self.request.user,
        )

    @action(detail=False, methods=["get"])
    def latest(self, request):
        qs = SensorReading.objects.filter(greenhouse__owner=request.user)

        greenhouse_id = request.query_params.get("greenhouse_id")
        if greenhouse_id:
            qs = qs.filter(greenhouse_id=greenhouse_id)

        readings = (
            qs
            .select_related("device", "greenhouse")
            .order_by("device", "-created_at")
            .distinct("device")
        )
        serializer = self.get_serializer(readings, many=True)
        return Response(serializer.data)


class AutomationRuleViewSet(viewsets.ModelViewSet):
    serializer_class = AutomationRuleSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return AutomationRule.objects.filter(
            greenhouse__owner=self.request.user,
            greenhouse__is_active=True,
            is_active=True,
        )


class PairDeviceView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PairDeviceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            greenhouse = Greenhouse.objects.get(
                pairing_code=serializer.validated_data["pairing_code"],
                owner=request.user,
                is_active=True,
            )
        except Greenhouse.DoesNotExist:
            return Response(
                {"detail": "Code d'appairage invalide."},
                status=status.HTTP_404_NOT_FOUND,
            )

        device, created = SensorDevice.objects.update_or_create(
            device_id=serializer.validated_data["device_id"],
            defaults={
                "greenhouse": greenhouse,
                "sensor_type": serializer.validated_data["sensor_type"],
            },
        )

        return Response(
            SensorDeviceSerializer(device).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
