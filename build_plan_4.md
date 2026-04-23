# Phase 4: Async Operations & Background Processing (Celery + Redis)

**Goal:** Offload heavy tasks (like sending emails and generating complex PDFs/tickets) to a background worker so the web server remains fast and responsive. Attendees will receive email confirmations containing `.ics` calendar invites and their QR tickets asynchronously.

## Backend Implementation

1.  **Infrastructure Setup:**
    *   Install required packages: `pip install celery redis icalendar`.
    *   Configure Celery in `config/celery.py` and initialize it in `config/__init__.py`.
    *   Add Redis configuration (`CELERY_BROKER_URL`) to `base.py`.

2.  **Task Creation (`apps/registrations/tasks.py`):**
    *   Create an asynchronous Celery task: `@shared_task def send_confirmation_email(registration_id)`.
    *   This task will:
        *   Fetch the `Registration` object.
        *   Generate an `.ics` file using the `icalendar` library.
        *   Attach the pre-generated QR code (from Phase 3).
        *   Send the email via Django's `EmailMessage`.

3.  **Service Integration (`apps/registrations/services.py`):**
    *   Update the existing registration logic to queue the Celery task instead of blocking the request. 
    *   Use `transaction.on_commit(lambda: send_confirmation_email.delay(registration.id))` to ensure the task is only queued if the database transaction succeeds.

## Verification Gate

- [ ] Is Redis running locally?
- [ ] Does the Celery worker start without errors?
- [ ] Does registering for an event return instantly to the frontend (< 500ms)?
- [ ] Does the confirmation email arrive in the background within 30 seconds?
- [ ] Does the email contain both the `.ics` calendar attachment and the QR code PNG?
