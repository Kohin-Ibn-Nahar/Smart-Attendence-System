import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './ui';

// UI-level guard only. The real enforcement is on the server for every API call.
export default function ProtectedRoute({ roles }) {
  const { profile, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <PageLoader />;
  if (!profile) return <Navigate to="/login" state={{ from: loc }} replace />;
  if (roles && !roles.includes(profile.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
