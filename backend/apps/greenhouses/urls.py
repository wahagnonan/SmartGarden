from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AutomationRuleViewSet,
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

urlpatterns = [
    path('iot/pair-device/', PairDeviceView.as_view(), name='pair_device'),
    path('', include(router.urls)),
]
