# Phase 3: Events CRUD + Registrations + RBAC Enforcement

**Goal:** Managers create/manage events. Attendees browse and register. SQLite throughout.

---

## 🛠️ Part 1: Backend — Events App

### Step 3.1: Event Model

Edit `backend/apps/events/models.py`:

```python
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
        return self.title

    @property
    def spots_remaining(self):
        return self.capacity - self.registrations.filter(status='confirmed').count()
```

---

### Step 3.2: Registration Model

Edit `backend/apps/registrations/models.py`:

```python
from django.db import models
from django.conf import settings
from apps.events.models import Event


class Registration(models.Model):
    STATUS_CHOICES = [
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('waitlisted', 'Waitlisted'),
    ]

    user       = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='registrations',
    )
    event      = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='registrations',
    )
    status     = models.CharField(max_length=20, choices=STATUS_CHOICES, default='confirmed')
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'event')  # one registration per user per event
        ordering = ['-registered_at']

    def __str__(self):
        return f"{self.user.username} → {self.event.title}"
```

---

### Step 3.3: Run Migrations

```bash
python manage.py makemigrations events registrations
python manage.py migrate
```

---

### Step 3.4: Event Serializers

Create `backend/apps/events/serializers.py`:

```python
from rest_framework import serializers
from .models import Event


class EventSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    spots_remaining     = serializers.IntegerField(read_only=True)

    class Meta:
        model  = Event
        fields = [
            'id', 'title', 'description', 'location',
            'start_time', 'end_time', 'capacity', 'status',
            'created_by_username', 'spots_remaining',
            'created_at',
        ]
        read_only_fields = ['id', 'created_by_username', 'spots_remaining', 'created_at']

    def validate(self, data):
        if data.get('end_time') and data.get('start_time'):
            if data['end_time'] <= data['start_time']:
                raise serializers.ValidationError("end_time must be after start_time.")
        return data
```

---

### Step 3.5: Event Views

Create `backend/apps/events/views.py`:

```python
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
from .models import Event
from .serializers import EventSerializer
from apps.users.permissions import IsAdminOrManager


class EventListCreateView(generics.ListCreateAPIView):
    serializer_class = EventSerializer

    def get_queryset(self):
        # Public: only published events. Managers: all their events.
        user = self.request.user
        if user.is_authenticated and user.role in ('admin', 'manager'):
            return Event.objects.all()
        return Event.objects.filter(status='published')

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminOrManager()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset         = Event.objects.all()
    serializer_class = EventSerializer

    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminOrManager()]

    def perform_update(self, serializer):
        event = self.get_object()
        user  = self.request.user
        if user.role != 'admin' and event.created_by != user:
            raise PermissionDenied("You can only edit your own events.")
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        if user.role != 'admin' and instance.created_by != user:
            raise PermissionDenied("You can only delete your own events.")
        instance.delete()
```

---

### Step 3.6: Event URLs

Create `backend/apps/events/urls.py`:

```python
from django.urls import path
from .views import EventListCreateView, EventDetailView

urlpatterns = [
    path('',      EventListCreateView.as_view(), name='event-list-create'),
    path('<int:pk>/', EventDetailView.as_view(),  name='event-detail'),
]
```

---

### Step 3.7: Registration Serializer

Create `backend/apps/registrations/serializers.py`:

```python
from rest_framework import serializers
from .models import Registration


class RegistrationSerializer(serializers.ModelSerializer):
    event_title    = serializers.CharField(source='event.title',      read_only=True)
    event_location = serializers.CharField(source='event.location',   read_only=True)
    event_start    = serializers.DateTimeField(source='event.start_time', read_only=True)
    username       = serializers.CharField(source='user.username',    read_only=True)

    class Meta:
        model  = Registration
        fields = [
            'id', 'event', 'event_title', 'event_location',
            'event_start', 'username', 'status', 'registered_at',
        ]
        read_only_fields = ['id', 'username', 'status', 'registered_at']
```

---

### Step 3.8: Registration Views

Create `backend/apps/registrations/views.py`:

```python
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from .models import Registration
from .serializers import RegistrationSerializer
from apps.events.models import Event


class RegisterForEventView(APIView):
    """POST /api/v1/registrations/  — attendee registers for an event."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        event_id = request.data.get('event')
        if not event_id:
            return Response({'detail': 'event field is required.'}, status=400)

        try:
            event = Event.objects.get(pk=event_id, status='published')
        except Event.DoesNotExist:
            return Response({'detail': 'Event not found or not published.'}, status=404)

        if event.spots_remaining <= 0:
            return Response({'detail': 'Event is fully booked.'}, status=400)

        reg, created = Registration.objects.get_or_create(
            user=request.user, event=event,
            defaults={'status': 'confirmed'},
        )

        if not created:
            return Response({'detail': 'Already registered for this event.'}, status=400)

        return Response(RegistrationSerializer(reg).data, status=201)


class MyRegistrationsView(generics.ListAPIView):
    """GET /api/v1/registrations/mine/  — list current user's registrations."""
    serializer_class   = RegistrationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Registration.objects.filter(user=self.request.user).select_related('event')


class CancelRegistrationView(APIView):
    """DELETE /api/v1/registrations/<id>/cancel/  — cancel a registration."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        try:
            reg = Registration.objects.get(pk=pk, user=request.user)
        except Registration.DoesNotExist:
            return Response({'detail': 'Registration not found.'}, status=404)

        reg.status = 'cancelled'
        reg.save(update_fields=['status'])
        return Response({'detail': 'Registration cancelled.'}, status=200)
```

---

### Step 3.9: Registration URLs

Create `backend/apps/registrations/urls.py`:

```python
from django.urls import path
from .views import RegisterForEventView, MyRegistrationsView, CancelRegistrationView

urlpatterns = [
    path('',             RegisterForEventView.as_view(),  name='register-event'),
    path('mine/',        MyRegistrationsView.as_view(),   name='my-registrations'),
    path('<int:pk>/cancel/', CancelRegistrationView.as_view(), name='cancel-registration'),
]
```

---

### Step 3.10: Wire URLs into Root

Update `backend/config/urls.py`:

```python
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def health_check(request):
    return JsonResponse({"status": "ok", "message": "Django Backend is live!"})


urlpatterns = [
    path('admin/',           admin.site.urls),
    path('api/v1/health/',   health_check,                    name='health-check'),
    path('api/v1/auth/',     include('apps.users.urls')),
    path('api/v1/events/',   include('apps.events.urls')),
    path('api/v1/registrations/', include('apps.registrations.urls')),
]
```

---

### Step 3.11: Register in Admin

Edit `backend/apps/events/admin.py`:

```python
from django.contrib import admin
from .models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display  = ('title', 'status', 'start_time', 'capacity', 'created_by')
    list_filter   = ('status',)
    search_fields = ('title', 'location')
```

Edit `backend/apps/registrations/admin.py`:

```python
from django.contrib import admin
from .models import Registration


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ('user', 'event', 'status', 'registered_at')
    list_filter  = ('status',)
```

---

### Step 3.12: Run Final Migrations

```bash
python manage.py makemigrations
python manage.py migrate
```

---

## 🎨 Part 2: Frontend — Events UI

### Step 3.13: Events List Page

Create `frontend/src/pages/EventsPage.jsx`:

```jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function EventsPage() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const [events, setEvents]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    api.get('/events/')
      .then(res => setEvents(res.data))
      .catch(() => setError('Failed to load events.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen">Loading events...</div>;
  if (error)   return <div className="auth-page"><p className="auth-error">{error}</p></div>;

  return (
    <div className="events-page">
      <div className="events-header">
        <h1>Events</h1>
        {user?.role !== 'attendee' && (
          <button className="btn-primary" onClick={() => navigate('/events/create')}>
            + Create Event
          </button>
        )}
      </div>

      {events.length === 0 && <p className="empty-state">No published events yet.</p>}

      <div className="events-grid">
        {events.map(ev => (
          <div key={ev.id} className="event-card" onClick={() => navigate(`/events/${ev.id}`)}>
            <div className="event-status">{ev.status}</div>
            <h2>{ev.title}</h2>
            <p className="event-meta">📍 {ev.location}</p>
            <p className="event-meta">🗓 {new Date(ev.start_time).toLocaleString('en-IN')}</p>
            <p className="event-spots">
              {ev.spots_remaining} / {ev.capacity} spots left
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

### Step 3.14: Event Detail Page

Create `frontend/src/pages/EventDetailPage.jsx`:

```jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function EventDetailPage() {
  const { id }    = useParams();
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const [event, setEvent]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg]         = useState('');

  useEffect(() => {
    api.get(`/events/${id}/`)
      .then(res => setEvent(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRegister = async () => {
    try {
      await api.post('/registrations/', { event: id });
      setMsg('✅ Registered successfully!');
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Registration failed.');
    }
  };

  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!event)  return <div className="loading-screen">Event not found.</div>;

  return (
    <div className="auth-page">
      <div className="welcome-card" style={{ maxWidth: '600px' }}>
        <button className="btn-secondary" onClick={() => navigate('/events')}
          style={{ marginBottom: '1rem' }}>← Back</button>
        <h1>{event.title}</h1>
        <p className="email-line">📍 {event.location}</p>
        <p className="email-line">🗓 {new Date(event.start_time).toLocaleString('en-IN')}</p>
        <p className="email-line">🎟 {event.spots_remaining} / {event.capacity} spots left</p>
        <p style={{ margin: '1rem 0', color: '#cbd5e1' }}>{event.description}</p>

        {msg && <div className="auth-error" style={{ marginBottom: '1rem' }}>{msg}</div>}

        {user && user.role === 'attendee' && event.spots_remaining > 0 && (
          <button className="btn-primary" onClick={handleRegister}>Register for Event</button>
        )}
        {event.spots_remaining === 0 && <p style={{ color: '#f87171' }}>Event is fully booked.</p>}
      </div>
    </div>
  );
}
```

---

### Step 3.15: Create Event Page (Managers Only)

Create `frontend/src/pages/CreateEventPage.jsx`:

```jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', description: '', location: '',
    start_time: '', end_time: '', capacity: 100, status: 'published',
  });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = e =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/events/', form);
      navigate(`/events/${res.data.id}`);
    } catch (err) {
      const data = err.response?.data;
      setError(typeof data === 'object' ? JSON.stringify(data) : 'Failed to create event.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit} style={{ maxWidth: '520px' }}>
        <h2>Create Event</h2>
        {error && <div className="auth-error">{error}</div>}

        {[
          { name: 'title',       label: 'Event Title',    type: 'text' },
          { name: 'location',    label: 'Location',       type: 'text' },
          { name: 'start_time',  label: 'Start Date/Time',type: 'datetime-local' },
          { name: 'end_time',    label: 'End Date/Time',  type: 'datetime-local' },
          { name: 'capacity',    label: 'Capacity',       type: 'number' },
        ].map(f => (
          <div className="form-group" key={f.name}>
            <label>{f.label}</label>
            <input
              name={f.name} type={f.type}
              value={form[f.name]} onChange={handleChange} required
            />
          </div>
        ))}

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description" rows={3}
            value={form.description} onChange={handleChange}
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: '8px', color: '#e2e8f0', padding: '0.7rem 1rem', fontFamily: 'inherit' }}
          />
        </div>

        <div className="form-group">
          <label>Status</label>
          <select name="status" value={form.status} onChange={handleChange}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Creating...' : 'Create Event'}
        </button>
      </form>
    </div>
  );
}
```

---

### Step 3.16: My Registrations Page

Create `frontend/src/pages/MyRegistrationsPage.jsx`:

```jsx
import { useState, useEffect } from 'react';
import api from '../api/axios';

export default function MyRegistrationsPage() {
  const [regs, setRegs]       = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/registrations/mine/')
      .then(res => setRegs(res.data))
      .finally(() => setLoading(false));
  }, []);

  const cancel = async (id) => {
    await api.delete(`/registrations/${id}/cancel/`);
    setRegs(prev => prev.map(r => r.id === id ? { ...r, status: 'cancelled' } : r));
  };

  if (loading) return <div className="loading-screen">Loading...</div>;

  return (
    <div className="events-page">
      <h1>My Registrations</h1>
      {regs.length === 0 && <p className="empty-state">No registrations yet.</p>}
      <div className="events-grid">
        {regs.map(r => (
          <div key={r.id} className="event-card">
            <div className="event-status">{r.status}</div>
            <h2>{r.event_title}</h2>
            <p className="event-meta">📍 {r.event_location}</p>
            <p className="event-meta">🗓 {new Date(r.event_start).toLocaleString('en-IN')}</p>
            {r.status === 'confirmed' && (
              <button className="btn-danger" style={{ marginTop: '1rem' }}
                onClick={() => cancel(r.id)}>Cancel Registration</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

### Step 3.17: Update Routing in `main.jsx`

Replace `frontend/src/main.jsx`:

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/guards/ProtectedRoute';
import RoleGuard from './components/guards/RoleGuard';

import LoginPage           from './pages/LoginPage';
import RegisterPage        from './pages/RegisterPage';
import HomePage            from './pages/HomePage';
import EventsPage          from './pages/EventsPage';
import EventDetailPage     from './pages/EventDetailPage';
import CreateEventPage     from './pages/CreateEventPage';
import MyRegistrationsPage from './pages/MyRegistrationsPage';

import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/login"    element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Any authenticated user */}
          <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
          <Route path="/events/:id" element={<ProtectedRoute><EventDetailPage /></ProtectedRoute>} />
          <Route path="/my-registrations" element={<ProtectedRoute><MyRegistrationsPage /></ProtectedRoute>} />

          {/* Managers and Admins only */}
          <Route path="/events/create" element={
            <RoleGuard allowedRoles={['manager', 'admin']}>
              <CreateEventPage />
            </RoleGuard>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
```

---

### Step 3.18: Add Events CSS to `index.css`

Append to `frontend/src/index.css`:

```css
/* ─── Events ─────────────────────────────────────────────────────────────── */
.events-page {
  min-height: 100vh;
  padding: 2rem;
  background: linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%);
}

.events-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 2rem;
}

.events-header h1 {
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.events-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.25rem;
}

.event-card {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 1.5rem;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.event-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
}

.event-card h2 { font-size: 1.1rem; font-weight: 600; margin: 0.5rem 0; }

.event-status {
  display: inline-block;
  background: rgba(102, 126, 234, 0.2);
  border: 1px solid rgba(102, 126, 234, 0.4);
  border-radius: 999px;
  color: #a5b4fc;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  padding: 0.15rem 0.65rem;
  text-transform: uppercase;
}

.event-meta  { color: #64748b; font-size: 0.85rem; margin-top: 0.35rem; }
.event-spots { color: #34d399; font-size: 0.85rem; margin-top: 0.75rem; font-weight: 600; }
.empty-state { color: #475569; font-size: 1rem; text-align: center; margin-top: 3rem; }
```

---

### Step 3.19: Add Navigation to `HomePage.jsx`

Update `frontend/src/pages/HomePage.jsx`:

```jsx
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const ROLE_BADGE = {
  admin:    { label: 'Admin',         color: '#dc2626' },
  manager:  { label: 'Event Manager', color: '#7c3aed' },
  attendee: { label: 'Attendee',      color: '#2563eb' },
};

export default function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const badge = ROLE_BADGE[user?.role] || ROLE_BADGE.attendee;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="home-page">
      <div className="welcome-card">
        <h1>Welcome back, {user?.username}! 👋</h1>
        <p>
          Signed in as{' '}
          <span className="role-badge" style={{ backgroundColor: badge.color }}>
            {badge.label}
          </span>
        </p>
        <p className="email-line">{user?.email}</p>

        <div className="home-actions">
          <button className="btn-secondary" onClick={() => navigate('/events')}>
            Browse Events
          </button>
          {user?.role === 'attendee' && (
            <button className="btn-secondary" onClick={() => navigate('/my-registrations')}>
              My Registrations
            </button>
          )}
          {(user?.role === 'manager' || user?.role === 'admin') && (
            <button className="btn-secondary" onClick={() => navigate('/events/create')}>
              Create Event
            </button>
          )}
          <button className="btn-danger" onClick={handleLogout}>Sign Out</button>
        </div>
      </div>
    </div>
  );
}
```

---

## 🛑 Phase 3 Gate — Self-Review Checklist

- [ ] `GET /api/v1/events/` → returns published events (empty list if none created yet)
- [ ] Manager logs in → sees "+ Create Event" button → creates an event → redirected to event detail
- [ ] `GET /api/v1/events/<id>/` → returns event detail with `spots_remaining`
- [ ] Attendee logs in → browses events → clicks "Register for Event" → `201` returned
- [ ] `GET /api/v1/registrations/mine/` → returns the attendee's registration
- [ ] Attendee clicks "Cancel Registration" → status changes to `cancelled`
- [ ] Attendee tries to register twice → gets `"Already registered"` error
- [ ] Event at capacity → `"Event is fully booked"` error
- [ ] Attendee tries `POST /api/v1/events/` → `403 Forbidden`
- [ ] Git commit: `"Phase 3: Events CRUD + Registrations + RBAC"`

> [!CAUTION]
> Test each checklist item before moving to Phase 4.

> [!NOTE]
> The `/events/create` route must be visited AFTER login as a manager/admin.
> Visiting it as an attendee redirects to `/` via RoleGuard.
