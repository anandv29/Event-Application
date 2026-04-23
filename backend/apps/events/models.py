from django.db import models
from django.conf import settings


class Event(models.Model):
    STATUS_CHOICES = [
        ('draft',     'Draft'),
        ('published', 'Published'),
        ('cancelled', 'Cancelled'),
    ]

    title       = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    location    = models.CharField(max_length=255)
    start_time  = models.DateTimeField()
    end_time    = models.DateTimeField()
    capacity    = models.PositiveIntegerField(default=100)
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    created_by  = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='events_created',
    )
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-start_time']

    def __str__(self):
        return f"{self.title} ({self.status})"

    @property
    def spots_remaining(self):
        """Live count of remaining capacity based on confirmed registrations."""
        return self.capacity - self.registrations.filter(status='confirmed').count()

    @property
    def is_full(self):
        return self.spots_remaining <= 0
