# Phase 7: Polish, CSV Export & Error Handling

**Goal:** Finalize the application with production-ready UX, data export capabilities, and robust global error handling.

## Backend Implementation

1.  **Profile Update:**
    *   Add a `PATCH /api/v1/users/me/` endpoint for profile updates (supports `multipart/form-data` if adding avatar uploads).

2.  **Data Export (`apps/events/views.py`):**
    *   Create `GET /api/v1/events/<id>/export-attendees/`: Generates and streams a CSV file containing attendee details for a specific event.
    *   Permission: `IsManager | IsAdmin`.

## Frontend Implementation

1.  **Global Error Handling:**
    *   Install `react-hot-toast` for elegant UI notifications.
    *   Update the Axios interceptor in `api/axios.js` to catch generic 500 errors and trigger toast notifications instead of failing silently.

2.  **CSV Export UI:**
    *   Add an "Export CSV" button to the `EventDetailPage` (visible only to managers).

3.  **Routing & UI Polish:**
    *   Create `pages/NotFoundPage.jsx` (404) to catch undefined routes.
    *   Final UI polish pass: check responsive design on mobile, hover effects, and loading skeletons on all pages.

## Verification Gate

- [ ] Can I update my profile and see it reflected?
- [ ] Does "Export CSV" download a valid CSV file?
- [ ] Does a 500 error show a user-friendly toast, not a blank screen?
- [ ] Does the 404 page render for invalid routes?
- [ ] Is the UI responsive on mobile (Chrome DevTools device mode)?
