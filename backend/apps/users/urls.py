from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UserViewSet, SetRefreshCookieView, DeleteRefreshCookieView

router = DefaultRouter()
router.register('', UserViewSet, basename='users')

urlpatterns = [
    path('', include(router.urls)),
    path('set-cookie/', SetRefreshCookieView.as_view(), name='set-cookie'),
    path('delete-cookie/', DeleteRefreshCookieView.as_view(), name='delete-cookie'),
]