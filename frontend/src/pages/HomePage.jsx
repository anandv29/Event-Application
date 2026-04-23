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

        <div className="home-actions" style={{ marginTop: '1.5rem' }}>
          <button className="btn-secondary" onClick={() => navigate('/events')}>
            🎉 Browse Events
          </button>

          {user?.role === 'attendee' && (
            <button className="btn-secondary" onClick={() => navigate('/my-registrations')}>
              📋 My Registrations
            </button>
          )}

          {(user?.role === 'manager' || user?.role === 'admin') && (
            <>
              <button className="btn-secondary" onClick={() => navigate('/events/create')}>
                ➕ Create Event
              </button>
              <button className="btn-secondary" onClick={() => navigate('/dashboard')}>
                📊 Dashboard
              </button>
            </>
          )}

          <button className="btn-danger" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
