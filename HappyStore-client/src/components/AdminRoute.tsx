// src/components/AdminRoute.tsx
import { Navigate, useLocation } from 'react-router-dom';
import { useStore } from './Layout';
import type { ReactNode } from 'react';

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { currentUser } = useStore();
  const location = useLocation();

  if (!currentUser || currentUser.role !== 'admin') {
    const redirect = encodeURIComponent(location.pathname);
    return <Navigate to={`/auth?mode=login&redirect=${redirect}`} replace />;
  }

  return <>{children}</>;
}