import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: string[];
}) {
  const { user, loading, error } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p role="status">Đang kiểm tra đăng nhập...</p>;
  }
  if (error) {
    return <p role="alert">{error}</p>;
  }
  if (!user || (roles && !roles.includes(user.role))) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/auth?mode=login&redirect=${redirect}`} replace />;
  }

  return <>{children}</>;
}
