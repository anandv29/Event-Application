from celery import shared_task
from django.utils import timezone
from datetime import timedelta
from apps.events.models import Event
from apps.registrations.models import Registration
from django.core.mail import send_mail
from django.conf import settings

@shared_task
def send_24h_reminders():
    now = timezone.now()
    tomorrow = now + timedelta(days=1)
    
    # Find events starting within the next 24 hours (with a 1 hour window to avoid duplicate sends)
    # This is a simple implementation. In production, you'd add a "reminder_sent" boolean to Event.
    events = Event.objects.filter(
        start_time__gte=tomorrow - timedelta(minutes=30),
        start_time__lte=tomorrow + timedelta(minutes=30),
        status='published'
    )
    
    for event in events:
        registrations = Registration.objects.filter(event=event, status='confirmed')
        for reg in registrations:
            user = reg.user
            subject = f"Reminder: {event.title} is starting tomorrow!"
            body = f"Hi {user.username},\n\nThis is a reminder that {event.title} starts tomorrow at {event.start_time.strftime('%Y-%m-%d %H:%M')}.\n\nLocation: {event.location}\n\nSee you there!"
            
            # Print for dev environment
            print(f"--- FAKE SENDING REMINDER TO {user.email} ---")
            print(body)
            
            # send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [user.email])
            
    return f"Sent reminders for {events.count()} events."
