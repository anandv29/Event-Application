import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import FeedbackModal from '../components/FeedbackModal';

export default function MyRegistrationsPage() {
  const navigate   = useNavigate();
  const [regs,     setRegs]    = useState([]);
  const [loading,  setLoading] = useState(true);
  const [canceling, setCanceling] = useState(null); // id of reg being cancelled
  const [feedbackReg, setFeedbackReg] = useState(null); // registration object for feedback modal


  const fetchRegs = useCallback(() => {
    setLoading(true);
    api.get('/registrations/mine/')
      .then(res => setRegs(res.data))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchRegs(); }, [fetchRegs]);

  const handleCancel = async (id) => {
    setCanceling(id);
    try {
      await api.delete(`/registrations/${id}/cancel/`);
      // Update status locally instead of refetching
      setRegs(prev => prev.map(r => r.id === id ? { ...r, status: 'cancelled' } : r));
    } catch (err) {
      alert(err.response?.data?.detail || 'Could not cancel registration.');
    } finally {
      setCanceling(null);
    }
  };

  const confirmed  = regs.filter(r => r.status === 'confirmed');
  const cancelled  = regs.filter(r => r.status === 'cancelled');

  if (loading) return <div className="loading-screen">Loading your registrations…</div>;

  return (
    <div className="events-page">
      <div className="events-header">
        <h1>My Registrations</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn-secondary" onClick={() => navigate('/events')}>
            Browse Events
          </button>
          <button className="btn-danger" onClick={() => navigate('/')}>
            ← Home
          </button>
        </div>
      </div>

      {regs.length === 0 && (
        <p className="empty-state">
          You haven't registered for any events yet.{' '}
          <span
            onClick={() => navigate('/events')}
            style={{ color: '#818cf8', cursor: 'pointer' }}
          >
            Browse events →
          </span>
        </p>
      )}

      {confirmed.length > 0 && (
        <>
          <h2 style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1rem',
            textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Confirmed ({confirmed.length})
          </h2>
          <div className="events-grid" style={{ marginBottom: '2rem' }}>
            {confirmed.map(r => {
              // Show feedback button if event end time has passed
              const isPast = new Date(r.event_end) < new Date();
              return (
                <RegistrationCard
                  key={r.id}
                  reg={r}
                  onCancel={!isPast ? handleCancel : undefined}
                  canceling={canceling}
                  onView={() => navigate(`/events/${r.event}`)}
                  onFeedback={isPast ? setFeedbackReg : undefined}
                />
              )
            })}
          </div>
        </>
      )}

      {cancelled.length > 0 && (
        <>
          <h2 style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1rem',
            textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Cancelled ({cancelled.length})
          </h2>
          <div className="events-grid">
            {cancelled.map(r => (
              <RegistrationCard key={r.id} reg={r} />
            ))}
          </div>
        </>
      )}
      
      {feedbackReg && (
        <FeedbackModal
          registration={feedbackReg}
          onClose={() => setFeedbackReg(null)}
          onSaved={() => {
            fetchRegs(); // Refetch to show updated rating
          }}
        />
      )}
    </div>
  );
}

function RegistrationCard({ reg, onCancel, canceling, onView, onFeedback }) {
  const isCancelled = reg.status === 'cancelled';
  return (
    <div className="event-card" style={{ cursor: 'default', opacity: isCancelled ? 0.55 : 1 }}>
      <span className="event-status">{reg.status}</span>
      <h2>{reg.event_title}</h2>
      <p className="event-meta">📍 {reg.event_location}</p>
      <p className="event-meta">
        🗓 {new Date(reg.event_start).toLocaleString('en-IN', {
          dateStyle: 'medium', timeStyle: 'short',
        })}
      </p>
      {!isCancelled && (
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          {onView && (
            <button className="btn-secondary" style={{ flex: 1 }} onClick={onView}>
              View
            </button>
          )}
          {onFeedback && (
            <button className="btn-secondary" style={{ flex: 1, borderColor: '#fbbf24', color: '#fbbf24' }} onClick={() => onFeedback(reg)}>
              ★ Feedback
            </button>
          )}
          {onCancel && (
            <button
              className="btn-danger"
              style={{ flex: 1 }}
              disabled={canceling === reg.id}
              onClick={() => onCancel(reg.id)}
            >
              {canceling === reg.id ? 'Cancelling…' : 'Cancel'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
