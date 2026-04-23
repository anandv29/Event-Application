import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

// Converts datetime-local string to ISO 8601 with seconds for Django
const toISO = (val) => (val ? `${val}:00` : '');

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title:       '',
    description: '',
    location:    '',
    start_time:  '',
    end_time:    '',
    capacity:    50,
    status:      'published',
  });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));  // clear field error on change
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    const payload = {
      ...form,
      start_time: toISO(form.start_time),
      end_time:   toISO(form.end_time),
      capacity:   Number(form.capacity),
    };

    try {
      const res = await api.post('/events/', payload);
      navigate(`/events/${res.data.id}`);
    } catch (err) {
      const data = err.response?.data;
      if (data && typeof data === 'object') {
        setErrors(data);
      } else {
        setErrors({ non_field_errors: 'Failed to create event. Please try again.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { name: 'title',      label: 'Event Title',     type: 'text' },
    { name: 'location',   label: 'Location / Venue', type: 'text' },
    { name: 'start_time', label: 'Start Date & Time',type: 'datetime-local' },
    { name: 'end_time',   label: 'End Date & Time',  type: 'datetime-local' },
    { name: 'capacity',   label: 'Capacity (seats)', type: 'number' },
  ];

  return (
    <div className="auth-page">
      <form
        className="auth-form"
        onSubmit={handleSubmit}
        style={{ maxWidth: '540px', width: '100%' }}
      >
        <button
          type="button"
          className="btn-secondary"
          onClick={() => navigate('/events')}
          style={{ marginBottom: '1rem' }}
        >
          ← Back
        </button>

        <h2>Create New Event</h2>

        {errors.non_field_errors && (
          <div className="auth-error">{errors.non_field_errors}</div>
        )}

        {fields.map(f => (
          <div className="form-group" key={f.name}>
            <label htmlFor={f.name}>{f.label}</label>
            <input
              id={f.name}
              name={f.name}
              type={f.type}
              value={form[f.name]}
              onChange={handleChange}
              min={f.type === 'number' ? 1 : undefined}
              required
            />
            {errors[f.name] && (
              <span className="field-error">{errors[f.name]}</span>
            )}
          </div>
        ))}

        <div className="form-group">
          <label htmlFor="description">Description (optional)</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={form.description}
            onChange={handleChange}
            placeholder="What's this event about?"
            style={{
              background:    'rgba(255,255,255,0.07)',
              border:        '1px solid rgba(255,255,255,0.15)',
              borderRadius:  '8px',
              color:         '#e2e8f0',
              fontFamily:    'inherit',
              fontSize:      '0.95rem',
              outline:       'none',
              padding:       '0.7rem 1rem',
              resize:        'vertical',
              width:         '100%',
            }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="status">Publish Status</label>
          <select id="status" name="status" value={form.status} onChange={handleChange}>
            <option value="draft">Draft (not visible to attendees)</option>
            <option value="published">Published (visible to everyone)</option>
          </select>
        </div>

        {errors.end_time && (
          <div className="auth-error">{errors.end_time}</div>
        )}

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Creating…' : 'Create Event'}
        </button>
      </form>
    </div>
  );
}
