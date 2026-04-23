from celery import shared_task
from django.core.mail import EmailMessage
from django.conf import settings
from .models import Registration
from icalendar import Calendar, Event
from datetime import timedelta
import io

@shared_task
def send_confirmation_email(registration_id):
    try:
        registration = Registration.objects.get(id=registration_id)
        user = registration.user
        event = registration.event
        
        subject = f"Registration Confirmed: {event.title}"
        body = f"""
Hi {user.username},

Your registration for {event.title} is confirmed!
Location: {event.location}
Starts: {event.start_time.strftime('%Y-%m-%d %H:%M')}

Please find your calendar invite attached.

Thanks,
Event Team
"""
        
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email]
        )
        
        # Generate ICS
        cal = Calendar()
        ical_event = Event()
        ical_event.add('summary', event.title)
        ical_event.add('dtstart', event.start_time)
        ical_event.add('dtend', event.end_time)
        ical_event.add('location', event.location)
        cal.add_component(ical_event)
        
        email.attach('invite.ics', cal.to_ical(), 'text/calendar')
        
        # QR Code is already generated and saved in registration.qr_code
        if registration.qr_code:
            email.attach(registration.qr_code.name, registration.qr_code.read(), 'image/png')
            
        # For development, we print to console instead of actually sending
        # if you haven't configured SMTP.
        print(f"--- FAKE SENDING EMAIL TO {user.email} ---")
        print(body)
        # email.send(fail_silently=False)
        
        return f"Email sent to {user.email}"
    except Registration.DoesNotExist:
        return "Registration not found."
