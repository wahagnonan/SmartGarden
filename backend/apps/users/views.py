from datetime import timedelta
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
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework.views import APIView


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
    permission_classes = [IsAuthenticated]
    def post(self, request):
        refresh_token = request.COOKIES.get("sg_refresh_token")
        
        response = Response(
            {"message": "Déconnexion réussie."},
            status=status.HTTP_200_OK
        )
        
        response.delete_cookie("sg_refresh_token", path="/")
        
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
            key="sg_refresh_token",
            value=tokens["refresh"],
            httponly=True,
            secure=not settings.DEBUG,
            samesite="Lax",
            max_age=timedelta(days=7),
            path="/",
        )
        return response


class CookieTokenRefreshView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get("sg_refresh_token")

        if not refresh_token:
            return Response(
                {"detail": "Aucun refresh token fourni."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        try:
            token = RefreshToken(refresh_token)

            if BlacklistedToken.objects.filter(token__jti=token.payload["jti"]).exists():
                return Response(
                    {"detail": "Refresh token blacklisté."},
                    status=status.HTTP_401_UNAUTHORIZED
                )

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
                        key="sg_refresh_token",
                        value=str(new_refresh),
                        httponly=True,
                        secure=not settings.DEBUG,
                        samesite="Lax",
                        max_age=timedelta(days=7),
                        path="/",
                    )

            return response

        except (TokenError, User.DoesNotExist):
            return Response(
                {"detail": "Refresh token invalide ou expiré."},
                status=status.HTTP_401_UNAUTHORIZED
            )


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)