from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SensorViewSet

router = DefaultRouter()
router.register('', SensorViewSet, basename='sensors')

urlpatterns = [
    path('', include(router.urls)),
]