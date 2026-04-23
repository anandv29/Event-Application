from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from django.db import IntegrityError, transaction

from .models import Registration
from .serializers import RegistrationSerializer
from apps.events.models import Event
from apps.users.permissions import IsAdminOrManager


class RegisterForEventView(APIView):
    """
    POST /api/v1/registrations/
    Body: { "event": <event_id> }

    Attendees (and any authenticated user) register for a published event.
    Checks:
      - Event exists and is published
      - Spots are still available
      - User hasn't already registered
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        event_id = request.data.get('event')
        if not event_id:
            return Response(
                {'detail': '"event" field is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            event = Event.objects.get(pk=event_id, status='published')
        except Event.DoesNotExist:
            return Response(
                {'detail': 'Event not found or not published.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if event.is_full:
            return Response(
                {'detail': 'This event is fully booked.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():
                reg = Registration.objects.create(
                    user=request.user,
                    event=event,
                    status='confirmed',
                )
                from .tasks import send_confirmation_email
                transaction.on_commit(lambda: send_confirmation_email.delay(reg.id))
        except IntegrityError:
            return Response(
                {'detail': 'You are already registered for this event.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            RegistrationSerializer(reg).data,
            status=status.HTTP_201_CREATED,
        )


class MyRegistrationsView(generics.ListAPIView):
    """
    GET /api/v1/registrations/mine/
    Returns all registrations for the currently logged-in user.
    """
    serializer_class   = RegistrationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Registration.objects
            .filter(user=self.request.user)
            .select_related('event', 'user')
        )


class CancelRegistrationView(APIView):
    """
    DELETE /api/v1/registrations/<id>/cancel/
    Cancels a confirmed registration. Only the owner can cancel their own.
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            reg = Registration.objects.select_related('event').get(
                pk=pk, user=request.user
            )
        except Registration.DoesNotExist:
            return Response(
                {'detail': 'Registration not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if reg.status == 'cancelled':
            return Response(
                {'detail': 'Registration is already cancelled.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reg.status = 'cancelled'
        reg.save(update_fields=['status'])
        return Response(
            {'detail': f'Registration for "{reg.event.title}" cancelled.'},
            status=status.HTTP_200_OK,
        )


class EventRegistrationsView(generics.ListAPIView):
    """
    GET /api/v1/registrations/event/<event_id>/
    Managers/Admins can see all registrations for a specific event.
    """
    serializer_class   = RegistrationSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return (
            Registration.objects
            .filter(event_id=self.kwargs['event_id'])
            .select_related('user', 'event')
        )

class FeedbackView(APIView):
    """
    PATCH /api/v1/registrations/<id>/feedback/
    Allows attendees to leave a rating and feedback after the event.
    """
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            reg = Registration.objects.select_related('event').get(
                pk=pk, user=request.user
            )
        except Registration.DoesNotExist:
            return Response(
                {'detail': 'Registration not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        rating = request.data.get('rating')
        feedback = request.data.get('feedback_text')

        # Uncomment this to enforce feedback only after event ends
        # from django.utils import timezone
        # if reg.event.end_time > timezone.now():
        #     return Response(
        #         {'detail': 'You can only leave feedback after the event ends.'},
        #         status=status.HTTP_400_BAD_REQUEST,
        #     )

        if rating is not None:
            reg.rating = rating
        if feedback is not None:
            reg.feedback_text = feedback
            
        reg.save(update_fields=['rating', 'feedback_text'])
        
        return Response(
            {'detail': 'Feedback submitted successfully.'},
            status=status.HTTP_200_OK,
        )

