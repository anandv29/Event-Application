# Phase 6: Automated Reminders & Feedback System

**Goal:** Improve attendee engagement with scheduled 24-hour event reminders and a post-event rating system.

## Backend Implementation

1.  **CRON Setup:**
    *   Install `django-celery-beat` and add it to `INSTALLED_APPS`.
    *   Run migrations.

2.  **Periodic Tasks (`apps/events/tasks.py`):**
    *   Create `@shared_task def send_24h_reminders()`: Queries events scheduled for the next 24 hours and queues reminder emails for all registered attendees.
    *   Schedule this task via Django Admin to run hourly.

3.  **Feedback API (`apps/registrations/views.py`):**
    *   Create a `FeedbackView` that allows attendees to PATCH their `rating` (1-5) and `feedback_text` on past events.
    *   Add validation to ensure feedback can only be submitted *after* the event's `end_time` has passed.
    *   Update analytics services to include average ratings calculation.

## Frontend Implementation

1.  **Feedback Components (`features/feedback/`):**
    *   Create `StarRating.jsx`: Interactive 1-5 star selection component.
    *   Create `FeedbackModal.jsx`: Modal form for submitting text feedback and ratings.

2.  **Integration (`pages/MyRegistrationsPage.jsx`):**
    *   Conditionally render a "Leave Feedback" button for past events.

## Verification Gate

- [ ] Does Celery Beat start without errors?
- [ ] If an event is scheduled for tomorrow, does the reminder task log email sends?
- [ ] Can an attendee leave a 1-5 star rating on a past event?
- [ ] Is feedback reflected in the Manager Dashboard analytics?
- [ ] Is there validation preventing feedback on future events?
