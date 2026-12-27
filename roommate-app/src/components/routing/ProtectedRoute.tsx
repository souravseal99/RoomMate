import { Navigate } from 'react-router-dom';
import type { JSX } from 'react';
import useAuth from '@/hooks/useAuth';
import { AppBrandLoader } from '@/components/app/AppBrandLoader';

export default function ProtectedRoute({
  children,
}: Readonly<{
  children: JSX.Element;
}>) {
  const { ready, isAuthenticated } = useAuth();

  if (!ready) return <AppBrandLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
