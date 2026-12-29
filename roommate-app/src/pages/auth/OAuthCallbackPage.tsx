import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { completeOAuthSignIn } from '@/api/authApi';
import useAuth from '@/hooks/useAuth';
import RememberMeStore from '@/lib/RememberMeStore';
import TokenStore from '@/lib/TokenStore';
import { AnimatedBrandSplash } from '@/components/common/AnimatedBrandSplash';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled: 'Sign-in was cancelled. You can try again anytime.',
  invalid_oauth_state: 'Your sign-in session expired. Please try again.',
  email_not_verified: 'Please verify your email address with your provider first.',
  account_exists_use_password:
    'An account with this email already exists. Please sign in with your email and password.',
  unsupported_provider: 'This sign-in provider is not supported.',
  oauth_not_configured:
    'This sign-in option is not configured yet. Please use your email and password.',
  oauth_unavailable:
    'This sign-in service is temporarily unavailable. Please try again or use your email and password.',
  oauth_failed: 'Could not complete sign-in. Please try again.',
};

export default function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const hasHandledRef = useRef(false);

  useEffect(() => {
    if (hasHandledRef.current) return;
    hasHandledRef.current = true;

    const errorCode = searchParams.get('error');
    if (errorCode) {
      toast.error(OAUTH_ERROR_MESSAGES[errorCode] || OAUTH_ERROR_MESSAGES.oauth_failed);
      navigate('/login', { replace: true });
      return;
    }

    const code = searchParams.get('code')?.trim();
    if (!code) {
      toast.error('Missing sign-in code. Please try again.');
      navigate('/login', { replace: true });
      return;
    }

    const finalizeOAuth = async () => {
      try {
        // Ensure a tab session ID exists before exchanging the 60s handoff code
        TokenStore.getSessionId();
        const res = await completeOAuthSignIn(code);
        const authData = res?.data?.data ?? res?.data;
        const token = authData?.accessToken;

        if (!token) {
          throw new Error('Missing access token');
        }

        RememberMeStore.save(authData?.rememberMe === true);
        login(token, authData?.email ?? null, authData?.name ?? null);
        navigate('/dashboard', { replace: true });
      } catch (err: unknown) {
        const message =
          err && typeof err === 'object' && 'response' in err
            ? ((err as { response?: { data?: { message?: string } } }).response?.data?.message ??
              OAUTH_ERROR_MESSAGES.oauth_failed)
            : OAUTH_ERROR_MESSAGES.oauth_failed;
        toast.error(message);
        navigate('/login', { replace: true });
      }
    };

    finalizeOAuth();
  }, [searchParams, navigate, login]);

  return <AnimatedBrandSplash isReady={false} />;
}
