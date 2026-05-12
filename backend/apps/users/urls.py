from django.urls import path, include
from .views import CookieLogoutView, CookieTokenPairView, CookieTokenRefreshView, RegisterView, CurrentUserView

urlpatterns = [
    path('token/', CookieTokenPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', CookieTokenRefreshView.as_view(), name='token_refresh'),
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('logout/', CookieLogoutView.as_view(), name='auth_logout'),
    path('me/', CurrentUserView.as_view(), name='user_detail'),
    path('password_reset/', include('django_rest_passwordreset.urls')),
]