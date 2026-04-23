import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function EventsPage() {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    api.get('/events/')
      .then(res => setEvents(res.data))
      .catch(() => setError('Failed to load events. Is the server running?'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen">Loading events…</div>;

  return (
    <div className="events-page">
      <div className="events-header">
        <h1>Events</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {user?.role === 'attendee' && (
            <button className="btn-secondary" onClick={() => navigate('/my-registrations')}>
              My Registrations
            </button>
          )}
          {(user?.role === 'manager' || user?.role === 'admin') && (
            <button className="btn-primary" onClick={() => navigate('/events/create')}>
              + Create Event
            </button>
          )}
          <button className="btn-danger" onClick={() => navigate('/')}>
            ← Home
          </button>
        </div>
      </div>

      {error && <div className="auth-error">{error}</div>}

      {!error && events.length === 0 && (
        <p className="empty-state">No published events yet. Check back later!</p>
      )}

      <div className="events-grid">
        {events.map(ev => (
          <div
            key={ev.id}
            className="event-card"
            onClick={() => navigate(`/events/${ev.id}`)}
          >
            <span className="event-status">{ev.status}</span>
            <h2>{ev.title}</h2>
            <p className="event-meta">📍 {ev.location}</p>
            <p className="event-meta">
              🗓 {new Date(ev.start_time).toLocaleString('en-IN', {
                dateStyle: 'medium', timeStyle: 'short',
              })}
            </p>
            <p className={`event-spots ${ev.spots_remaining === 0 ? 'event-spots--full' : ''}`}>
              {ev.spots_remaining === 0
                ? '❌ Fully Booked'
                : `🎟 ${ev.spots_remaining} / ${ev.capacity} spots left`}
            </p>
            <p className="event-meta" style={{ marginTop: '0.5rem', fontSize: '0.78rem' }}>
              By {ev.created_by_username}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
