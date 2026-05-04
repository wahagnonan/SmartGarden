"""
URL configuration for Garden project.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('djoser.urls')),
    path('api/auth/', include('djoser.urls.authtoken')),
    path('api/auth/', include('social_django.urls', namespace='social')),
    path('api/users/', include('apps.users.urls')),
    path('api/sensors/', include('apps.sensors.urls')),
    path('api/irrigation/', include('apps.irrigation.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)