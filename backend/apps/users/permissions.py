from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    """Only users with role='admin' can access this endpoint."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'admin'
        )


class IsManager(BasePermission):
    """Only users with role='manager' can access this endpoint."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'manager'
        )


class IsAdminOrManager(BasePermission):
    """Admins and Event Managers can access this endpoint."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ('admin', 'manager')
        )


class IsAttendee(BasePermission):
    """Only users with role='attendee' can access this endpoint."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'attendee'
        )
