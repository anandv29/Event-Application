from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied, ValidationError
from .models import Event
from .serializers import EventSerializer, EventListSerializer
from apps.users.permissions import IsAdminOrManager


class EventListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/events/  — Anyone sees published events.
                            Managers/Admins see all (including drafts).
    POST /api/v1/events/  — Managers and Admins only.
    """

    def get_serializer_class(self):
        # Use lightweight serializer for lists
        if self.request.method == 'GET':
            return EventListSerializer
        return EventSerializer

    def get_queryset(self):
        user = self.request.user
        qs   = Event.objects.select_related('created_by')

        # Managers/admins see everything; others only see published
        if user.is_authenticated and user.role in ('admin', 'manager'):
            return qs.all()
        return qs.filter(status='published')

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminOrManager()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/v1/events/<id>/  — Anyone.
    PATCH  /api/v1/events/<id>/  — Manager who created it, or Admin.
    DELETE /api/v1/events/<id>/  — Manager who created it, or Admin.
    """
    queryset         = Event.objects.select_related('created_by').all()
    serializer_class = EventSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrManager()]

    def _check_ownership(self, event):
        user = self.request.user
        if user.role != 'admin' and event.created_by != user:
            raise PermissionDenied("You can only modify events you created.")

    def perform_update(self, serializer):
        self._check_ownership(self.get_object())
        serializer.save()

    def perform_destroy(self, instance):
        self._check_ownership(instance)
        instance.delete()
