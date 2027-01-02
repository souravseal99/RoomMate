import { Navigate } from 'react-router-dom';
import type { JSX } from 'react';
import useAuth from '@/hooks/useAuth';
import { AnimatedBrandSplash } from '@/components/common/AnimatedBrandSplash';

export default function ProtectedRoute({
  children,
}: Readonly<{
  children: JSX.Element;
}>) {
  const { ready, isAuthenticated } = useAuth();

  if (!ready) return <AnimatedBrandSplash isReady={false} />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
