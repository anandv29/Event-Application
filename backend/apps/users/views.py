from django.conf import settings
from django.contrib.auth import get_user_model, authenticate
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .serializers import RegisterSerializer, UserSerializer
from .services import get_tokens_for_user

User = get_user_model()


# ─────────────────────────────────────────────
# Helper: attach JWT tokens as HttpOnly cookies
# ─────────────────────────────────────────────
def set_auth_cookies(response, access_token: str, refresh_token: str):
    """Attaches both JWT tokens as HttpOnly cookies to the response object."""
    response.set_cookie(
        key=settings.AUTH_COOKIE,
        value=access_token,
        max_age=settings.AUTH_COOKIE_MAX_AGE,
        secure=settings.AUTH_COOKIE_SECURE,
        httponly=settings.AUTH_COOKIE_HTTP_ONLY,
        samesite=settings.AUTH_COOKIE_SAMESITE,
    )
    response.set_cookie(
        key=settings.AUTH_COOKIE_REFRESH,
        value=refresh_token,
        max_age=60 * 60 * 24,   # 1 day
        secure=settings.AUTH_COOKIE_SECURE,
        httponly=settings.AUTH_COOKIE_HTTP_ONLY,
        samesite=settings.AUTH_COOKIE_SAMESITE,
    )
    return response


# ─────────────────────────────────────────────
# POST /api/v1/auth/register/
# ─────────────────────────────────────────────
class RegisterView(APIView):
    """
    Creates a new user account.
    On success: returns user data + sets HttpOnly JWT cookies.
    Anyone can access (no auth required to register).
    """
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            tokens = get_tokens_for_user(user)
            response = Response(
                UserSerializer(user).data,
                status=status.HTTP_201_CREATED,
            )
            return set_auth_cookies(response, tokens['access'], tokens['refresh'])
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────
# POST /api/v1/auth/login/
# ─────────────────────────────────────────────
class LoginView(APIView):
    """
    Authenticates username + password.
    On success: returns user data + sets HttpOnly JWT cookies.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        if not username or not password:
            return Response(
                {'detail': 'Username and password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, username=username, password=password)

        if user is None:
            return Response(
                {'detail': 'Invalid credentials.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        tokens = get_tokens_for_user(user)
        response = Response(UserSerializer(user).data, status=status.HTTP_200_OK)
        return set_auth_cookies(response, tokens['access'], tokens['refresh'])


# ─────────────────────────────────────────────
# POST /api/v1/auth/logout/
# ─────────────────────────────────────────────
class LogoutView(APIView):
    """
    Blacklists the refresh token so it can't be reused.
    Deletes both cookies from the browser.
    Requires authentication (can't logout if not logged in).
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.AUTH_COOKIE_REFRESH)
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()   # invalidate in DB
            except TokenError:
                pass  # already invalid — still clear cookies below

        response = Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)
        response.delete_cookie(settings.AUTH_COOKIE)
        response.delete_cookie(settings.AUTH_COOKIE_REFRESH)
        return response


# ─────────────────────────────────────────────
# POST /api/v1/auth/token/refresh/
# ─────────────────────────────────────────────
class RefreshTokenView(APIView):
    """
    Reads the refresh token from the cookie.
    Issues a new access token (and new refresh token because ROTATE=True).
    Called silently by the Axios interceptor on 401 errors.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get(settings.AUTH_COOKIE_REFRESH)

        if not refresh_token:
            return Response(
                {'detail': 'Refresh token not found.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            refresh = RefreshToken(refresh_token)
            new_access = str(refresh.access_token)
            new_refresh = str(refresh)   # rotated refresh token
        except TokenError as e:
            return Response({'detail': str(e)}, status=status.HTTP_401_UNAUTHORIZED)

        response = Response({'detail': 'Token refreshed.'}, status=status.HTTP_200_OK)
        return set_auth_cookies(response, new_access, new_refresh)


# ─────────────────────────────────────────────
# GET /api/v1/auth/me/
# ─────────────────────────────────────────────
class MeView(APIView):
    """
    Returns the currently authenticated user's info.
    The React app calls this on load to restore auth state.
    Returns 401 if the cookie is missing or expired.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)
