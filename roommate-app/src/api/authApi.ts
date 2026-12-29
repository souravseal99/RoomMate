import api, { refreshSession } from '@/api/axios';
import { SERVER_BASE_URL } from '@/api/config';
import type { LoginPayload, RegisterPayload } from '@/types/authTypes';

export { refreshSession };

export type OAuthProviderKey = 'google' | 'github';

export const registerUser = async (payload: RegisterPayload) =>
  await api.post('/auth/register', payload);

export const loginUser = async (payload: LoginPayload) => await api.post('/auth/login', payload);

export const logoutUser = async (sessionId?: string) =>
  await api.get('/auth/logout', sessionId ? { headers: { 'X-Session-Id': sessionId } } : undefined);

export const getOAuthStartUrl = (provider: OAuthProviderKey, rememberMe = false): string => {
  const base = SERVER_BASE_URL.replace(/\/+$/, '');
  return `${base}/auth/oauth/${provider}/start?rememberMe=${rememberMe ? 'true' : 'false'}`;
};

export const completeOAuthSignIn = async (code: string) =>
  await api.post('/auth/oauth/complete', { code });
