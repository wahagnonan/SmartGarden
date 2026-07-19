from collections import Counter
from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Alert, Greenhouse, MaintenanceTicket, PlatformSettings


class AdminDashboardSerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    active_greenhouses = serializers.IntegerField()
    open_tickets = serializers.IntegerField()
    critical_alerts = serializers.IntegerField()
    greenhouses_by_type = serializers.DictField(child=serializers.IntegerField())
    tickets_by_priority = serializers.DictField(child=serializers.IntegerField())
    recent_tickets = serializers.ListField(child=serializers.DictField())
    users_recent = serializers.ListField(child=serializers.DictField())


class AdminDashboardView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        total_users = User.objects.count()
        active_greenhouses = Greenhouse.objects.filter(is_active=True).count()
        open_tickets = MaintenanceTicket.objects.exclude(status__in=['resolved', 'closed']).count()
        critical_alerts = Alert.objects.filter(severity__in=['critical', 'emergency'], status='active').count()

        gh_types = Greenhouse.objects.filter(is_active=True).values('greenhouse_type').annotate(
            count=Count('id')
        )
        greenhouses_by_type = {item['greenhouse_type']: item['count'] for item in gh_types}

        tickets = MaintenanceTicket.objects.values('priority').annotate(count=Count('id'))
        tickets_by_priority = {item['priority']: item['count'] for item in tickets}

        recent_tickets = MaintenanceTicket.objects.select_related('client', 'greenhouse').order_by('-created_at')[:5]
        recent_tickets_data = [
            {
                'id': str(t.id),
                'title': t.title,
                'client': t.client.username,
                'greenhouse': t.greenhouse.name if t.greenhouse else '—',
                'priority': t.priority,
                'status': t.status,
                'created_at': t.created_at,
            }
            for t in recent_tickets
        ]

        users_recent = User.objects.order_by('-date_joined')[:5]
        users_data = [
            {
                'id': u.id,
                'username': u.username,
                'email': u.email,
                'date_joined': u.date_joined,
                'greenhouses': u.greenhouses.filter(is_active=True).count(),
            }
            for u in users_recent
        ]

        data = {
            'total_users': total_users,
            'active_greenhouses': active_greenhouses,
            'open_tickets': open_tickets,
            'critical_alerts': critical_alerts,
            'greenhouses_by_type': greenhouses_by_type,
            'tickets_by_priority': tickets_by_priority,
            'recent_tickets': recent_tickets_data,
            'users_recent': users_data,
        }
        return Response(data)


class AdminClientListSerializer(serializers.ModelSerializer):
    greenhouses_count = serializers.SerializerMethodField()
    tickets_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'is_active', 'date_joined', 'last_login', 'greenhouses_count', 'tickets_count']

    def get_greenhouses_count(self, obj):
        return obj.greenhouses.filter(is_active=True).count()

    def get_tickets_count(self, obj):
        return obj.maintenance_tickets.count()


class AdminClientListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        search = request.query_params.get('search', '')
        users = User.objects.all().order_by('-date_joined')
        if search:
            users = users.filter(
                Q(username__icontains=search) | Q(email__icontains=search)
            )
        serializer = AdminClientListSerializer(users[:50], many=True)
        return Response(serializer.data)


class AdminGreenhouseListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        search = request.query_params.get('search', '')
        status_filter = request.query_params.get('status', '')
        greenhouses = Greenhouse.objects.select_related('owner').all()
        if search:
            greenhouses = greenhouses.filter(
                Q(name__icontains=search) | Q(owner__username__icontains=search) | Q(city__icontains=search)
            )
        if status_filter:
            greenhouses = greenhouses.filter(status=status_filter)

        data = [
            {
                'id': str(g.id),
                'name': g.name,
                'owner': g.owner.username,
                'owner_id': g.owner.id,
                'greenhouse_type': g.greenhouse_type,
                'status': g.status,
                'city': g.city,
                'country': g.country,
                'surface': g.surface,
                'cultures_count': g.cultures.filter(is_active=True).count(),
                'sensors_count': g.sensors.filter(is_active=True).count(),
                'created_at': g.created_at,
            }
            for g in greenhouses[:50]
        ]
        return Response(data)


class MaintenanceTicketSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source='client.username', read_only=True)
    greenhouse_name = serializers.CharField(source='greenhouse.name', read_only=True, default='—')
    assigned_to_name = serializers.CharField(source='assigned_to.username', read_only=True, default='—')

    class Meta:
        model = MaintenanceTicket
        fields = '__all__'


class AdminMaintenanceView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        status_filter = request.query_params.get('status', '')
        priority_filter = request.query_params.get('priority', '')
        tickets = MaintenanceTicket.objects.select_related('client', 'greenhouse', 'assigned_to').all()
        if status_filter:
            tickets = tickets.filter(status=status_filter)
        if priority_filter:
            tickets = tickets.filter(priority=priority_filter)
        serializer = MaintenanceTicketSerializer(tickets.order_by('-created_at')[:50], many=True)
        return Response(serializer.data)

    def patch(self, request, pk):
        try:
            ticket = MaintenanceTicket.objects.get(pk=pk)
        except MaintenanceTicket.DoesNotExist:
            return Response({'detail': 'Ticket introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = MaintenanceTicketSerializer(ticket, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        if 'status' in serializer.validated_data and serializer.validated_data['status'] in ('resolved', 'closed'):
            serializer.validated_data['resolved_at'] = timezone.now()

        serializer.save()
        return Response(serializer.data)


class AdminSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSettings
        fields = '__all__'


class AdminSettingsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        settings, _ = PlatformSettings.objects.get_or_create(pk=1)
        serializer = AdminSettingsSerializer(settings)
        return Response(serializer.data)

    def patch(self, request):
        settings, _ = PlatformSettings.objects.get_or_create(pk=1)
        serializer = AdminSettingsSerializer(settings, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
