import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function EventDetailPage() {
  const { id }   = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event,   setEvent]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg,     setMsg]     = useState({ text: '', type: '' }); // type: 'success' | 'error'
  const [working, setWorking] = useState(false);

  useEffect(() => {
    api.get(`/events/${id}/`)
      .then(res => setEvent(res.data))
      .catch(() => setMsg({ text: 'Event not found.', type: 'error' }))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRegister = async () => {
    setWorking(true);
    setMsg({ text: '', type: '' });
    try {
      await api.post('/registrations/', { event: id });
      setMsg({ text: '✅ You are registered! See "My Registrations".', type: 'success' });
      // Refresh spots count
      const res = await api.get(`/events/${id}/`);
      setEvent(res.data);
    } catch (err) {
      setMsg({
        text: err.response?.data?.detail || 'Registration failed.',
        type: 'error',
      });
    } finally {
      setWorking(false);
    }
  };

  if (loading) return <div className="loading-screen">Loading…</div>;

  if (!event && msg.text) {
    return (
      <div className="auth-page">
        <div className="auth-error">{msg.text}</div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="welcome-card" style={{ maxWidth: '640px', textAlign: 'left' }}>
        <button
          className="btn-secondary"
          onClick={() => navigate('/events')}
          style={{ marginBottom: '1.25rem', display: 'inline-block' }}
        >
          ← Back to Events
        </button>

        <div style={{ marginBottom: '0.75rem' }}>
          <span className="event-status">{event.status}</span>
        </div>

        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{event.title}</h1>

        <p className="event-meta">📍 {event.location}</p>
        <p className="event-meta">
          🗓 Start: {new Date(event.start_time).toLocaleString('en-IN', {
            dateStyle: 'full', timeStyle: 'short',
          })}
        </p>
        <p className="event-meta">
          🏁 End: {new Date(event.end_time).toLocaleString('en-IN', {
            dateStyle: 'full', timeStyle: 'short',
          })}
        </p>

        {event.description && (
          <p style={{ color: '#cbd5e1', margin: '1rem 0', lineHeight: 1.6 }}>
            {event.description}
          </p>
        )}

        <p className={`event-spots ${event.is_full ? 'event-spots--full' : ''}`}
          style={{ margin: '1rem 0' }}>
          {event.is_full
            ? '❌ Fully Booked'
            : `🎟 ${event.spots_remaining} / ${event.capacity} spots remaining`}
        </p>

        {msg.text && (
          <div
            className="auth-error"
            style={msg.type === 'success'
              ? { background: 'rgba(52,211,153,0.1)', borderColor: 'rgba(52,211,153,0.4)', color: '#6ee7b7' }
              : {}}
          >
            {msg.text}
          </div>
        )}

        {/* Attendees can register if event is published and has spots */}
        {user?.role === 'attendee' && event.status === 'published' && !event.is_full && (
          <button
            className="btn-primary"
            onClick={handleRegister}
            disabled={working}
            style={{ marginTop: '0.5rem' }}
          >
            {working ? 'Registering…' : 'Register for this Event'}
          </button>
        )}

        {/* Managers who created this event can edit it */}
        {(user?.role === 'admin' || (user?.role === 'manager' && event.created_by_username === user.username)) && (
          <button
            className="btn-secondary"
            onClick={() => navigate(`/events/${id}/edit`)}
            style={{ marginTop: '0.5rem' }}
          >
            ✏️ Edit Event
          </button>
        )}
      </div>
    </div>
  );
}
