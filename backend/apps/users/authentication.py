from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from django.conf import settings


class CookieJWTAuthentication(JWTAuthentication):
    """
    Reads the JWT access token from an HttpOnly cookie
    instead of the Authorization: Bearer <token> header.
    This is more secure because JS cannot read HttpOnly cookies.
    """

    def authenticate(self, request):
        raw_token = request.COOKIES.get(settings.AUTH_COOKIE)

        if raw_token is None:
            return None  # No cookie present → treat as anonymous

        try:
            validated_token = self.get_validated_token(raw_token)
        except (InvalidToken, TokenError):
            return None  # Expired or tampered token → anonymous

        return self.get_user(validated_token), validated_token
