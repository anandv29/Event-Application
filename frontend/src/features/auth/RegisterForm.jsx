import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

export default function RegisterForm() {
  const { register } = useAuth();
  const navigate     = useNavigate();

  const [form, setForm]       = useState({
    username: '',
    email: '',
    password: '',
    role: 'attendee',
  });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      // DRF returns field-level errors as { field: ["message"] }
      setErrors(err.response?.data || { detail: 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (field) =>
    errors[field] ? (
      <span className="field-error">{errors[field][0]}</span>
    ) : null;

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <h2>Create Account</h2>

      {errors.detail && <div className="auth-error">{errors.detail}</div>}

      <div className="form-group">
        <label htmlFor="reg-username">Username</label>
        <input
          id="reg-username"
          name="username"
          type="text"
          placeholder="Choose a username"
          value={form.username}
          onChange={handleChange}
          autoComplete="username"
          required
        />
        {fieldError('username')}
      </div>

      <div className="form-group">
        <label htmlFor="reg-email">Email</label>
        <input
          id="reg-email"
          name="email"
          type="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={handleChange}
          autoComplete="email"
          required
        />
        {fieldError('email')}
      </div>

      <div className="form-group">
        <label htmlFor="reg-password">Password</label>
        <input
          id="reg-password"
          name="password"
          type="password"
          placeholder="Minimum 8 characters"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />
        {fieldError('password')}
      </div>

      <div className="form-group">
        <label htmlFor="reg-role">I am joining as...</label>
        <select
          id="reg-role"
          name="role"
          value={form.role}
          onChange={handleChange}
        >
          <option value="attendee">Attendee — browse and register for events</option>
          <option value="manager">Event Manager — create and manage events</option>
        </select>
      </div>

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? 'Creating account...' : 'Create Account'}
      </button>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </form>
  );
}
