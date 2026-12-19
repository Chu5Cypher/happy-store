// src/components/AdminRoute.tsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { ReactNode } from 'react';

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading, error } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p role="status">Đang kiểm tra đăng nhập...</p>;
  }
  if (error) {
    return <p role="alert">{error}</p>;
  }
  if (!user || user.role !== 'admin') {
    const redirect = encodeURIComponent(location.pathname);
    return <Navigate to={`/auth?mode=login&redirect=${redirect}`} replace />;
  }

  return <>{children}</>;
}