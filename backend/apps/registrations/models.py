from django.db import models
from django.conf import settings
from apps.events.models import Event


class Registration(models.Model):
    STATUS_CHOICES = [
        ('confirmed',  'Confirmed'),
        ('cancelled',  'Cancelled'),
        ('waitlisted', 'Waitlisted'),
    ]

    user          = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='registrations',
    )
    event         = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='registrations',
    )
    status        = models.CharField(max_length=20, choices=STATUS_CHOICES, default='confirmed')
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Prevents a user from registering for the same event twice at DB level
        unique_together = ('user', 'event')
        ordering        = ['-registered_at']

    def __str__(self):
        return f"{self.user.username} → {self.event.title} [{self.status}]"
