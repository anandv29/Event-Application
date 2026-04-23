from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model

User = get_user_model()


def get_tokens_for_user(user) -> dict:
    """
    Generates a fresh access + refresh JWT token pair for a given user.
    Returns a dict with 'access' and 'refresh' string tokens.
    """
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


def assign_role(user, role: str):
    """
    Changes a user's role and persists the change.
    Raises ValueError if the role is not in the allowed choices.
    """
    allowed_roles = [choice[0] for choice in User.ROLE_CHOICES]
    if role not in allowed_roles:
        raise ValueError(f"Invalid role '{role}'. Allowed: {allowed_roles}")
    user.role = role
    user.save(update_fields=['role'])
    return user
