import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthForm } from '@/components/auth/AuthForm';
import { loginUser, registerUser } from '@/api/authApi';
import useAuth from '@/hooks/useAuth';
import RememberMeStore from '@/lib/RememberMeStore';
import TokenStore from '@/lib/TokenStore';
import { AUTH_MODE_LOGIN, AUTH_MODE_REGISTER } from '@/schemas/authSchemas';
import type { LoginPayload, RegisterPayload } from '@/types/authTypes';

/**
 * Single persistent route component for both /login and /register.
 * Prevents unmounting AuthPageShell and AuthForm when toggling between auth modes.
 */
export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mode = location.pathname === '/register' ? AUTH_MODE_REGISTER : AUTH_MODE_LOGIN;
  const inviteCode = (searchParams.get('code') || '').trim().toUpperCase();
  const returnUrl = searchParams.get('returnUrl');

  const handleSubmit = async (values: LoginPayload | RegisterPayload) => {
    setIsSubmitting(true);
    try {
      // Ensure session ID exists before login/register
      TokenStore.getSessionId();
      const isRegister = mode === AUTH_MODE_REGISTER;
      const res = isRegister
        ? await registerUser(values as RegisterPayload)
        : await loginUser(values as LoginPayload);

      const authData = res?.data?.data ?? res?.data;
      const token = authData?.accessToken;
      if (token) {
        if (!isRegister) {
          RememberMeStore.save(values.rememberMe === true);
        }
        login(token, authData?.email ?? null, authData?.name ?? null);
        if (isRegister) {
          navigate(
            inviteCode
              ? `/households?code=${encodeURIComponent(inviteCode)}&action=join`
              : '/dashboard'
          );
        }
      }
    } catch (e: unknown) {
      const fallbackMsg =
        mode === AUTH_MODE_REGISTER
          ? 'Registration failed. Please try again.'
          : 'Login failed. Please check your credentials.';
      const errorMsg =
        e && typeof e === 'object' && 'response' in e
          ? ((e as { response?: { data?: { message?: string } } }).response?.data?.message ??
            fallbackMsg)
          : fallbackMsg;
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (mode === AUTH_MODE_LOGIN && isAuthenticated) {
      if (inviteCode) {
        navigate(`/households?code=${encodeURIComponent(inviteCode)}&action=join`);
      } else if (returnUrl) {
        navigate(returnUrl);
      } else {
        navigate('/dashboard');
      }
    }
  }, [mode, isAuthenticated, inviteCode, returnUrl, navigate]);

  return <AuthForm mode={mode} onSubmit={handleSubmit} isLoading={isSubmitting} />;
}
