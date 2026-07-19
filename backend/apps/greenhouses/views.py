from collections import defaultdict
from datetime import date, timedelta

from django.db.models import Avg, Count, OuterRef, Prefetch, Q, Subquery
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Alert, AutomationRule, Culture, Equipment, EquipmentSchedule, Greenhouse, SensorDevice, SensorReading
from .serializers import (
    AlertSerializer,
    AutomationRuleSerializer,
    CultureSerializer,
    DashboardStatsSerializer,
    EquipmentScheduleSerializer,
    EquipmentSerializer,
    GreenhouseSerializer,
    GreenhouseWithReadingSerializer,
    PairDeviceSerializer,
    SensorDeviceSerializer,
    SensorReadingSerializer,
)


class GreenhouseViewSet(viewsets.ModelViewSet):
    serializer_class = GreenhouseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Greenhouse.objects.filter(owner=self.request.user, is_active=True)
        search = self.request.query_params.get('search', '')
        status_filter = self.request.query_params.get('status', '')
        if search:
            qs = qs.filter(
                Q(name__icontains=search) |
                Q(city__icontains=search) |
                Q(country__icontains=search) |
                Q(location__icontains=search) |
                Q(description__icontains=search)
            )
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['post'])
    def toggle_equipment(self, request, pk=None):
        greenhouse = self.get_object()
        equipment = request.data.get('equipment')
        state = request.data.get('state')
        valid_equipment = set(
            greenhouse.equipment.values_list('equipment_type', flat=True)
        ) | {'pump', 'fan', 'light'}
        if equipment not in valid_equipment:
            return Response({'detail': f'Équipement invalide.'}, status=400)
        states = dict(greenhouse.equipment_states or {})
        states[equipment] = bool(state)
        greenhouse.equipment_states = states
        greenhouse.save(update_fields=['equipment_states', 'updated_at'])
        return Response(greenhouse.equipment_states)

    @action(detail=True, methods=['get'])
    def alerts(self, request, pk=None):
        greenhouse = self.get_object()
        seven_days_ago = timezone.now() - timedelta(days=7)
        readings = SensorReading.objects.filter(
            greenhouse=greenhouse,
            created_at__gte=seven_days_ago,
        )[:50]
        active_alerts = []
        for r in readings:
            if r.temperature is not None and r.temperature > (greenhouse.temp_max or 35):
                active_alerts.append({'title': 'Température élevée', 'message': f'{r.temperature}°C', 'type': 'error', 'created_at': r.created_at})
            if r.humidity is not None and r.humidity < (greenhouse.humidity_min or 30):
                active_alerts.append({'title': 'Humidité basse', 'message': f'{r.humidity}%', 'type': 'warning', 'created_at': r.created_at})
            if r.soil_humidity is not None and r.soil_humidity < (greenhouse.soil_humidity_min or 25):
                active_alerts.append({'title': 'Sol sec', 'message': f'{r.soil_humidity}%', 'type': 'warning', 'created_at': r.created_at})
        return Response(active_alerts[:20])


class SensorDeviceViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SensorDeviceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = SensorDevice.objects.filter(
            greenhouse__owner=self.request.user,
            greenhouse__is_active=True,
            is_active=True,
        )
        greenhouse_id = self.request.query_params.get('greenhouse_id')
        if greenhouse_id:
            queryset = queryset.filter(greenhouse_id=greenhouse_id)
        return queryset


class SensorReadingViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SensorReadingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = SensorReading.objects.filter(
            greenhouse__owner=self.request.user,
        )
        greenhouse_id = self.request.query_params.get('greenhouse_id')
        if greenhouse_id:
            queryset = queryset.filter(greenhouse_id=greenhouse_id)
        return queryset.select_related('device', 'greenhouse')

    @action(detail=False, methods=['get'])
    def latest(self, request):
        queryset = self.get_queryset()
        latest_for_device = SensorReading.objects.filter(
            greenhouse__owner=request.user,
            device=OuterRef('device'),
        )

        greenhouse_id = request.query_params.get('greenhouse_id')
        if greenhouse_id:
            latest_for_device = latest_for_device.filter(
                greenhouse_id=greenhouse_id,
            )

        latest_ids = latest_for_device.order_by('-created_at').values('id')[:1]
        readings = queryset.filter(id__in=Subquery(latest_ids))
        return Response(self.get_serializer(readings, many=True).data)


class AutomationRuleViewSet(viewsets.ModelViewSet):
    serializer_class = AutomationRuleSerializer
    permission_classes = [IsAuthenticated]
    ordering = ['-created_at']

    def get_queryset(self):
        return AutomationRule.objects.filter(
            greenhouse__owner=self.request.user,
            greenhouse__is_active=True,
        ).select_related('greenhouse').order_by('-created_at')


class PairDeviceView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PairDeviceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            greenhouse = Greenhouse.objects.get(
                pairing_code=serializer.validated_data['pairing_code'],
                owner=request.user,
                is_active=True,
            )
        except Greenhouse.DoesNotExist:
            return Response(
                {'detail': "Code d'appairage invalide."},
                status=status.HTTP_404_NOT_FOUND,
            )

        device_id = serializer.validated_data['device_id']
        device = SensorDevice.objects.filter(device_id=device_id).first()

        if device and device.greenhouse.owner_id != request.user.id:
            return Response(
                {'detail': 'Ce capteur est deja associe a une autre serre.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        response_status = status.HTTP_200_OK if device else status.HTTP_201_CREATED
        if device:
            device.greenhouse = greenhouse
            device.sensor_type = serializer.validated_data['sensor_type']
            device.is_active = True
            device.save(
                update_fields=[
                    'greenhouse',
                    'sensor_type',
                    'is_active',
                    'updated_at',
                ],
            )
        else:
            device = SensorDevice.objects.create(
                device_id=device_id,
                greenhouse=greenhouse,
                sensor_type=serializer.validated_data['sensor_type'],
            )

        return Response(
            SensorDeviceSerializer(device).data,
            status=response_status,
        )


class EquipmentViewSet(viewsets.ModelViewSet):
    serializer_class = EquipmentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Equipment.objects.filter(
            greenhouse__owner=self.request.user,
            greenhouse__is_active=True,
            is_active=True,
        ).select_related('greenhouse').prefetch_related('schedules')
        greenhouse_id = self.request.query_params.get('greenhouse_id')
        equipment_type = self.request.query_params.get('type')
        if greenhouse_id:
            qs = qs.filter(greenhouse_id=greenhouse_id)
        if equipment_type:
            qs = qs.filter(equipment_type=equipment_type)
        return qs

    def perform_create(self, serializer):
        greenhouse = serializer.validated_data.get('greenhouse')
        if greenhouse and greenhouse.owner != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Cette serre ne vous appartient pas.")
        serializer.save()


class AlertViewSet(viewsets.ModelViewSet):
    serializer_class = AlertSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Alert.objects.filter(
            greenhouse__owner=self.request.user,
            greenhouse__is_active=True,
        ).select_related('greenhouse')
        status_filter = self.request.query_params.get('status', '')
        severity_filter = self.request.query_params.get('severity', '')
        greenhouse_id = self.request.query_params.get('greenhouse_id', '')
        if status_filter:
            qs = qs.filter(status=status_filter)
        if severity_filter:
            qs = qs.filter(severity=severity_filter)
        if greenhouse_id:
            qs = qs.filter(greenhouse_id=greenhouse_id)
        return qs

    @action(detail=True, methods=['post'])
    def take_charge(self, request, pk=None):
        alert = self.get_object()
        alert.status = 'in_progress'
        alert.save(update_fields=['status', 'updated_at'])
        return Response(self.get_serializer(alert).data)

    @action(detail=True, methods=['post'])
    def resolve(self, request, pk=None):
        alert = self.get_object()
        alert.status = 'resolved'
        alert.resolved_at = timezone.now()
        alert.resolved_by = request.user.username
        alert.save(update_fields=['status', 'resolved_at', 'resolved_by', 'updated_at'])
        return Response(self.get_serializer(alert).data)


class EquipmentScheduleViewSet(viewsets.ModelViewSet):
    serializer_class = EquipmentScheduleSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = EquipmentSchedule.objects.filter(
            equipment__greenhouse__owner=self.request.user,
            equipment__is_active=True,
        ).select_related('equipment')
        equipment_id = self.request.query_params.get('equipment_id')
        if equipment_id:
            qs = qs.filter(equipment_id=equipment_id)
        return qs

    def perform_create(self, serializer):
        equipment = serializer.validated_data.get('equipment')
        if equipment and equipment.greenhouse.owner != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Cet équipement ne vous appartient pas.")
        serializer.save()


class CultureViewSet(viewsets.ModelViewSet):
    serializer_class = CultureSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Culture.objects.filter(
            greenhouse__owner=self.request.user,
            greenhouse__is_active=True,
            is_active=True,
        ).select_related('greenhouse')
        greenhouse_id = self.request.query_params.get('greenhouse_id')
        if greenhouse_id:
            queryset = queryset.filter(greenhouse_id=greenhouse_id)
        return queryset

    def perform_create(self, serializer):
        greenhouse = serializer.validated_data.get('greenhouse')
        if greenhouse and greenhouse.owner != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Cette serre ne vous appartient pas.")
        serializer.save()


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        greenhouses = Greenhouse.objects.filter(owner=user, is_active=True)
        greenhouse_ids = greenhouses.values_list('id', flat=True)

        latest_per_gh = SensorReading.objects.filter(
            greenhouse=OuterRef('pk'),
        ).order_by('-created_at').values('id')[:1]
        greenhouses = greenhouses.prefetch_related(
            Prefetch('readings',
                queryset=SensorReading.objects.filter(
                    id__in=Subquery(latest_per_gh)
                ),
                to_attr='_latest')
        )

        cultures = Culture.objects.filter(
            greenhouse__in=greenhouse_ids,
            is_active=True,
        ).select_related('greenhouse')

        readings = SensorReading.objects.filter(
            greenhouse__in=greenhouse_ids,
        ).select_related('device', 'greenhouse')

        latest_ids = SensorReading.objects.filter(
            greenhouse__in=greenhouse_ids,
            device=OuterRef('device'),
        ).order_by('-created_at').values('id')[:1]
        latest_readings = readings.filter(id__in=Subquery(latest_ids))

        rules = AutomationRule.objects.filter(
            greenhouse__in=greenhouse_ids,
            is_active=True,
        )

        today = timezone.now().date()
        active_alerts = []
        greenhouse_thresholds = {
            g.id: g for g in greenhouses.only(
                'id', 'temp_max', 'humidity_min', 'soil_humidity_min'
            )
        }
        for r in latest_readings:
            gh = greenhouse_thresholds.get(r.greenhouse_id)
            if r.temperature is not None and r.temperature > (gh.temp_max if gh else 35):
                active_alerts.append({
                    'title': 'Temperature elevee',
                    'message': f'{r.temperature}°C detecte',
                    'type': 'error',
                    'greenhouse_id': str(r.greenhouse_id),
                })
            if r.humidity is not None and r.humidity < (gh.humidity_min if gh else 30):
                active_alerts.append({
                    'title': 'Humidite basse',
                    'message': f'Humidite a {r.humidity}%',
                    'type': 'warning',
                    'greenhouse_id': str(r.greenhouse_id),
                })
            if r.soil_humidity is not None and r.soil_humidity < (gh.soil_humidity_min if gh else 25):
                active_alerts.append({
                    'title': 'Sol sec',
                    'message': f'Humidite sol a {r.soil_humidity}%',
                    'type': 'warning',
                    'greenhouse_id': str(r.greenhouse_id),
                })

        data = {
            'active_greenhouses': greenhouses.count(),
            'cultures_en_cours': cultures.filter(status='growing').count(),
            'alertes_critiques': len(active_alerts),
            'automatisations_actives': rules.count(),
            'greenhouses': GreenhouseWithReadingSerializer(greenhouses, many=True).data,
            'upcoming_harvests': CultureSerializer(
                cultures.filter(estimated_harvest_date__gte=today, status__in=['planned', 'growing'])
                .order_by('estimated_harvest_date')[:5],
                many=True,
            ).data,
            'recent_readings': SensorReadingSerializer(latest_readings.order_by('-created_at')[:10], many=True).data,
            'active_alerts': active_alerts,
        }

        return Response(data)


class DashboardReportsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        greenhouse_id = request.query_params.get('greenhouse_id')
        period = request.query_params.get('period', '7d')

        period_map = {'today': 1, '7d': 7, '30d': 30, '1y': 365}
        days = period_map.get(period, 7)
        since = timezone.now() - timedelta(days=days)

        greenhouses = Greenhouse.objects.filter(owner=user, is_active=True)
        if greenhouse_id:
            greenhouses = greenhouses.filter(id=greenhouse_id)
        gh_ids = greenhouses.values_list('id', flat=True)

        # -- Evolution data (daily aggregation) --
        readings = SensorReading.objects.filter(
            greenhouse_id__in=gh_ids,
            created_at__gte=since,
        ).order_by('created_at')

        daily = defaultdict(lambda: {'temps': [], 'hums': [], 'soils': []})
        for r in readings:
            day = r.created_at.date().isoformat()
            if r.temperature is not None:
                daily[day]['temps'].append(r.temperature)
            if r.humidity is not None:
                daily[day]['hums'].append(r.humidity)
            if r.soil_humidity is not None:
                daily[day]['soils'].append(r.soil_humidity)

        sorted_days = sorted(daily.keys())
        evolution = {
            'labels': sorted_days,
            'temperature': [round(sum(daily[d]['temps'])/len(daily[d]['temps']), 1) if daily[d]['temps'] else None for d in sorted_days],
            'humidity': [round(sum(daily[d]['hums'])/len(daily[d]['hums']), 1) if daily[d]['hums'] else None for d in sorted_days],
            'soil_humidity': [round(sum(daily[d]['soils'])/len(daily[d]['soils']), 1) if daily[d]['soils'] else None for d in sorted_days],
        }

        # -- Optimal zones (from first greenhouse's thresholds) --
        first_gh = greenhouses.first()
        optimal = {
            'temp_min': first_gh.temp_min if first_gh else 15,
            'temp_max': first_gh.temp_max if first_gh else 35,
        }

        # -- Equipment usage (minutes/day estimate) --
        equipment_items = Equipment.objects.filter(
            greenhouse_id__in=gh_ids, is_active=True
        ).prefetch_related('schedules')
        eq_usage = defaultdict(float)
        for eq in equipment_items:
            if eq.mode == 'scheduled' and eq.schedules.exists():
                for s in eq.schedules.all():
                    start = s.start_time
                    end = s.end_time
                    mins = (end.hour * 60 + end.minute) - (start.hour * 60 + start.minute)
                    if mins > 0:
                        eq_usage[eq.get_equipment_type_display()] += mins * (days / 7)
            elif eq.is_on:
                eq_usage[eq.get_equipment_type_display()] += days * 60  # assume 1h/day when on

        # -- Alert distribution --
        alerts_qs = Alert.objects.filter(
            greenhouse_id__in=gh_ids, created_at__gte=since
        ).values('alert_type').annotate(count=Count('id'))
        alert_dist = {
            'labels': [],
            'values': [],
        }
        type_labels = dict(Alert.ALERT_TYPES)
        for a in alerts_qs:
            alert_dist['labels'].append(type_labels.get(a['alert_type'], a['alert_type']))
            alert_dist['values'].append(a['count'])

        # -- Culture distribution --
        cultures_qs = Culture.objects.filter(
            greenhouse_id__in=gh_ids, is_active=True
        ).values('status').annotate(count=Count('id'))
        status_labels = dict(Culture.STATUS_CHOICES)
        culture_dist = {
            'labels': [],
            'values': [],
        }
        for c in cultures_qs:
            culture_dist['labels'].append(status_labels.get(c['status'], c['status']))
            culture_dist['values'].append(c['count'])

        # -- Indicators --
        all_readings = SensorReading.objects.filter(greenhouse_id__in=gh_ids, created_at__gte=since)
        agg = all_readings.aggregate(
            avg_temp=Avg('temperature'),
            avg_humidity=Avg('humidity'),
        )
        irrigation_count = equipment_items.filter(equipment_type='irrigation', is_on=True).count()
        harvest_count = Culture.objects.filter(
            greenhouse_id__in=gh_ids, status='harvested', is_active=True,
        ).count()

        indicators = {
            'avg_temperature': round(agg['avg_temp'], 1) if agg['avg_temp'] else None,
            'avg_humidity': round(agg['avg_humidity'], 1) if agg['avg_humidity'] else None,
            'water_used': irrigation_count * days * 10,  # estimate: 10L/day per active irrigation
            'harvests': harvest_count,
        }

        return Response({
            'evolution': evolution,
            'optimal': optimal,
            'equipment_usage': {
                'labels': list(eq_usage.keys()),
                'values': [int(v) for v in eq_usage.values()],
            },
            'alert_distribution': alert_dist,
            'culture_distribution': culture_dist,
            'indicators': indicators,
        })
