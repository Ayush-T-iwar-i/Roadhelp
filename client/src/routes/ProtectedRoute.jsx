import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
export default function ProtectedRoute({ roles }) {
  const { t } = useLang();
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center">{t('loading')}</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
