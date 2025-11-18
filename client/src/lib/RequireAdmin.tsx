import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getUser } from './auth';

export default function RequireAdmin({ children }: { children: ReactNode }) {
  const user = getUser();
  const loc = useLocation();
  if (!user) return <Navigate to="/signin" state={{ from: loc.pathname }} replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}
