from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import IrrigationZoneViewSet

router = DefaultRouter()
router.register('', IrrigationZoneViewSet, basename='irrigation')

urlpatterns = [
    path('', include(router.urls)),
]