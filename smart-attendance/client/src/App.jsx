import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import { PageLoader } from './components/ui';
import { Login, Register, Forgot } from './pages/AuthPages';
import CrOverview from './pages/cr/Overview';
import CrClasses from './pages/cr/Classes';
import ClassDetail from './pages/cr/ClassDetail';
import CrSettings from './pages/cr/Settings';
import AdminOverview from './pages/admin/Overview';
import AdminUsers from './pages/admin/Users';
import AdminClasses from './pages/admin/Classes';
import AdminAudit from './pages/admin/Audit';

const crNav = [
  { to: '/cr', label: 'Overview', end: true },
  { to: '/cr/classes', label: 'Classes' },
  { to: '/cr/settings', label: 'Integrations' },
];
const adminNav = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/classes', label: 'Classes' },
  { to: '/admin/audit', label: 'Audit log' },
];

function Home() {
  const { profile, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!profile) return <Navigate to="/login" replace />;
  return <Navigate to={profile.role === 'admin' ? '/admin' : profile.role === 'cr' ? '/cr' : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<Forgot />} />

      <Route element={<ProtectedRoute roles={['cr', 'admin']} />}>
        <Route path="/cr" element={<Layout nav={crNav} title="Class Representative" />}>
          <Route index element={<CrOverview />} />
          <Route path="classes" element={<CrClasses />} />
          <Route path="classes/:id" element={<ClassDetail />} />
          <Route path="settings" element={<CrSettings />} />
        </Route>
      </Route>

      {/* Completely separate admin panel */}
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<Layout nav={adminNav} title="Admin Panel" tone="slate" />}>
          <Route index element={<AdminOverview />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="classes" element={<AdminClasses />} />
          <Route path="audit" element={<AdminAudit />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
