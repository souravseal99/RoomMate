// src/features/auth/LoginPage.tsx
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthForm } from '../../components/auth/AuthForm';
import { loginUser } from '../../api/authApi';
import useAuth from '@/hooks/useAuth';
import { useEffect, useState } from 'react';
import RememberMeStore from '@/lib/RememberMeStore';
import TokenStore from '@/lib/TokenStore';
import { AUTH_MODE_LOGIN } from '@/schemas/authSchemas';
import type { LoginPayload, RegisterPayload } from '@/types/authTypes';
import { toast } from 'sonner';

export default function LoginPage() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inviteCode = (searchParams.get('code') || '').trim().toUpperCase();
  const returnUrl = searchParams.get('returnUrl');

  const onSubmit = async (values: LoginPayload | RegisterPayload) => {
    setIsSubmitting(true);
    try {
      // Ensure session ID exists before login
      TokenStore.getSessionId();
      const res = await loginUser(values as LoginPayload);

      const authData = res?.data?.data ?? res?.data;
      const token = authData?.accessToken;
      if (token) {
        RememberMeStore.save(values.rememberMe === true);
        login(token, authData?.email ?? null, authData?.name ?? null);
      }
    } catch (e: unknown) {
      console.error('Login failed: ', e);
      const errorMsg =
        e && typeof e === 'object' && 'response' in e
          ? ((e as { response?: { data?: { message?: string } } }).response?.data?.message ??
            'Login failed. Please check your credentials.')
          : 'Login failed. Please check your credentials.';
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      if (inviteCode) {
        nav(`/households?code=${encodeURIComponent(inviteCode)}&action=join`);
      } else if (returnUrl) {
        nav(returnUrl);
      } else {
        nav('/dashboard');
      }
    }
  }, [isAuthenticated, inviteCode, returnUrl, nav]);

  return <AuthForm mode={AUTH_MODE_LOGIN} onSubmit={onSubmit} isLoading={isSubmitting} />;
}
