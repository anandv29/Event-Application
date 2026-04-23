import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * Wraps routes that are restricted to specific roles.
 * Usage: <RoleGuard allowedRoles={['manager', 'admin']}><Dashboard /></RoleGuard>
 *
 * - Not logged in → /login
 * - Logged in but wrong role → / (home page)
 */
export default function RoleGuard({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="loading-screen">Loading...</div>;

  if (!user) return <Navigate to="/login" replace />;

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
