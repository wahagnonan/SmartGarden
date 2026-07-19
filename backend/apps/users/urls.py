from django.urls import include, path

from .views import (
    ChangePasswordView,
    CookieLogoutView,
    CookieTokenPairView,
    CookieTokenRefreshView,
    CurrentUserView,
    DeleteAccountView,
    ProfileView,
    RegisterView,
)

urlpatterns = [
    path('token/', CookieTokenPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', CookieTokenRefreshView.as_view(), name='token_refresh'),
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('logout/', CookieLogoutView.as_view(), name='auth_logout'),
    path('me/', CurrentUserView.as_view(), name='user_detail'),
    path('profile/', ProfileView.as_view(), name='user_profile'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
    path('delete-account/', DeleteAccountView.as_view(), name='delete_account'),
    path('password_reset/', include('django_rest_passwordreset.urls')),
]
