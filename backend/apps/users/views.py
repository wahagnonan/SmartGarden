from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.generics import CreateAPIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from .serializers import RegisterSerializer, UserSerializer
from django.contrib.auth.models import User
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework.views import APIView


def _refresh_cookie_options():
    lifetime = settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"]
    return {
        "httponly": True,
        "secure": not settings.DEBUG,
        "samesite": settings.JWT_REFRESH_COOKIE_SAMESITE,
        "max_age": int(lifetime.total_seconds()),
        "path": "/",
    }


def _delete_refresh_cookie(response):
    response.delete_cookie(
        settings.JWT_REFRESH_COOKIE_NAME,
        path="/",
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
    )


class RegisterView(CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        return Response({
            "user": RegisterSerializer(user).data,
            "message": "Utilisateur créé avec succès."
        }, status=status.HTTP_201_CREATED)


class CookieLogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        
        response = Response(
            {"message": "Déconnexion réussie."},
            status=status.HTTP_200_OK
        )
        
        _delete_refresh_cookie(response)
        
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except TokenError:
                pass
        
        return response


class CookieTokenPairView(TokenObtainPairView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        tokens = serializer.validated_data
        
        # Récupérer l'utilisateur depuis le serializer
        user = serializer.user

        response = Response({
            "access": tokens["access"],
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            }
        }, status=status.HTTP_200_OK)

        response.set_cookie(
            key=settings.JWT_REFRESH_COOKIE_NAME,
            value=tokens["refresh"],
            **_refresh_cookie_options(),
        )
        return response


class CookieTokenRefreshView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)

        if not refresh_token:
            response = Response(
                {"detail": "Aucun refresh token fourni."},
                status=status.HTTP_401_UNAUTHORIZED
            )
            _delete_refresh_cookie(response)
            return response

        try:
            token = RefreshToken(refresh_token)

            access = str(token.access_token)

            response = Response({
                "access": access,
            }, status=status.HTTP_200_OK)

            rotate = settings.SIMPLE_JWT.get("ROTATE_REFRESH_TOKENS", False)
            if rotate:
                token.blacklist()
                user_id = token.payload.get("user_id")
                if user_id:
                    user = User.objects.get(id=user_id)
                    new_refresh = RefreshToken.for_user(user)
                    response.set_cookie(
                        key=settings.JWT_REFRESH_COOKIE_NAME,
                        value=str(new_refresh),
                        **_refresh_cookie_options(),
                    )

            return response

        except (TokenError, User.DoesNotExist):
            response = Response(
                {"detail": "Refresh token invalide ou expiré."},
                status=status.HTTP_401_UNAUTHORIZED
            )
            _delete_refresh_cookie(response)
            return response


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)
