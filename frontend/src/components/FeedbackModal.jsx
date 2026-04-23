import { useState } from 'react';
import api from '../../api/axios';

export default function FeedbackModal({ registration, onClose, onSaved }) {
  const [rating, setRating] = useState(registration.rating || 0);
  const [feedback, setFeedback] = useState(registration.feedback_text || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.patch(`/registrations/${registration.id}/feedback/`, {
        rating,
        feedback_text: feedback
      });
      onSaved();
      onClose();
    } catch (err) {
      alert("Failed to save feedback.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <div style={{
        background: '#1e293b', padding: '2rem', borderRadius: '12px', width: '90%', maxWidth: '400px', color: '#fff'
      }}>
        <h3 style={{ marginBottom: '1rem' }}>Event Feedback</h3>
        <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>How was {registration.event.title}?</p>
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', fontSize: '2rem' }}>
            {[1, 2, 3, 4, 5].map(star => (
              <span 
                key={star} 
                onClick={() => setRating(star)}
                style={{ cursor: 'pointer', color: star <= rating ? '#fbbf24' : '#475569' }}
              >
                ★
              </span>
            ))}
          </div>
          
          <textarea
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            placeholder="Tell us what you thought..."
            rows={4}
            style={{
              width: '100%', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', marginBottom: '1.5rem', resize: 'vertical'
            }}
          />
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading || rating === 0} className="btn-primary">
              {loading ? 'Saving...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
