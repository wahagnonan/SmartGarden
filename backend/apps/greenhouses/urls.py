from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .admin_views import (
    AdminClientListView,
    AdminDashboardView,
    AdminGreenhouseListView,
    AdminMaintenanceView,
    AdminSettingsView,
)
from .views import (
    AlertViewSet,
    AutomationRuleViewSet,
    CultureViewSet,
    DashboardReportsView,
    DashboardStatsView,
    EquipmentScheduleViewSet,
    EquipmentViewSet,
    GreenhouseViewSet,
    PairDeviceView,
    SensorDeviceViewSet,
    SensorReadingViewSet,
)


router = DefaultRouter()
router.register('greenhouses', GreenhouseViewSet, basename='greenhouse')
router.register('devices', SensorDeviceViewSet, basename='device')
router.register('readings', SensorReadingViewSet, basename='reading')
router.register('rules', AutomationRuleViewSet, basename='rule')
router.register('cultures', CultureViewSet, basename='culture')
router.register('equipment', EquipmentViewSet, basename='equipment')
router.register('equipment-schedules', EquipmentScheduleViewSet, basename='equipment-schedule')
router.register('alerts', AlertViewSet, basename='alert')

urlpatterns = [
    path('iot/pair-device/', PairDeviceView.as_view(), name='pair_device'),
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard_stats'),
    path('dashboard/reports/', DashboardReportsView.as_view(), name='dashboard_reports'),
    path('admin/dashboard/', AdminDashboardView.as_view(), name='admin_dashboard'),
    path('admin/clients/', AdminClientListView.as_view(), name='admin_clients'),
    path('admin/greenhouses/', AdminGreenhouseListView.as_view(), name='admin_greenhouses'),
    path('admin/maintenance/', AdminMaintenanceView.as_view(), name='admin_maintenance'),
    path('admin/maintenance/<uuid:pk>/', AdminMaintenanceView.as_view(), name='admin_maintenance_detail'),
    path('admin/settings/', AdminSettingsView.as_view(), name='admin_settings'),
    path('', include(router.urls)),
]
