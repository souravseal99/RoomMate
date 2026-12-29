import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import UnauthenticatedLayout from '@/layouts/UnAuthenticatedLayout';
import AuthenticatedLayout from '@/layouts/AuthenticatedLayout';
import ProtectedRoute from '@/components/routing/ProtectedRoute';
import HouseholdGuard from '@/components/routing/HouseholdGuard';
import { AnimatedBrandSplash } from '@/components/common/AnimatedBrandSplash';
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton';
import { ExpenseProvider } from '@/contexts/ExpenseContext';
import { InventoryProvider } from '@/contexts/InventoryContext';

// Route-level code splitting to reduce initial JS bundle size
const AuthPage = lazy(() => import('@/pages/auth/AuthPage'));
const OnboardingPage = lazy(() => import('@/pages/onboarding/OnboardingPage'));
const Dashboard = lazy(() => import('@/pages/dashboard/Dashboard'));
const Households = lazy(() => import('@/pages/households/Households'));
const Chores = lazy(() => import('@/pages/chores/Chores'));
const Expenses = lazy(() => import('@/pages/expenses/Expenses'));
const Inventory = lazy(() => import('@/pages/inventory/Inventory'));
const JoinRedirectPage = lazy(() => import('@/pages/auth/JoinRedirectPage'));
const OAuthCallbackPage = lazy(() => import('@/pages/auth/OAuthCallbackPage'));
const Profile = lazy(() => import('@/pages/profile/Profile'));
const Settings = lazy(() => import('@/pages/settings/Settings'));
const ErrorPage = lazy(() => import('@/pages/ErrorPage'));

function AppRouter() {
  return (
    <Suspense fallback={<AnimatedBrandSplash isReady={false} />}>
      <Routes>
        {/* Deep-link invite landing route */}
        <Route path="/join" element={<JoinRedirectPage />} />
        <Route path="/auth/callback" element={<OAuthCallbackPage />} />

        {/* Unauthenticated routes — shared AuthPage stays mounted across login/register */}
        <Route element={<UnauthenticatedLayout />}>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage />} />
        </Route>

        {/* Onboarding route — authenticated, outside HouseholdGuard */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />

        {/* Authenticated routes */}
        <Route
          element={
            <ProtectedRoute>
              <AuthenticatedLayout />
            </ProtectedRoute>
          }
        >
          {/* Base accessible authenticated route (Onboarding & Workspace Management) */}
          <Route path="/households" element={<Households />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />

          {/* Feature routes protected by HouseholdGuard (Enforces active household) */}
          <Route element={<HouseholdGuard />}>
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<DashboardSkeleton />}>
                  <Dashboard />
                </Suspense>
              }
            />
            <Route path="/chores" element={<Chores />} />
            <Route
              path="/expenses"
              element={
                <ExpenseProvider>
                  <Expenses />
                </ExpenseProvider>
              }
            />
            <Route
              path="/inventory"
              element={
                <InventoryProvider>
                  <Inventory />
                </InventoryProvider>
              }
            />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<ErrorPage />} />
      </Routes>
    </Suspense>
  );
}

export default AppRouter;
