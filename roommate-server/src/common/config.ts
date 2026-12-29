import { env } from '@src/common/utils/env';
import { SignOptions } from 'jsonwebtoken';

export const INTERNAL_SERVER_ERROR = 'Internal Server Error';

export const BCRYPT_SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);

const isProduction = process.env.NODE_ENV === 'production';

export const JWT_SECRET = isProduction
  ? env('JWT_SECRET')
  : process.env.JWT_SECRET || 'dev_jwt_secret_key_change_in_production';

export const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '15m') as SignOptions['expiresIn'];

export const JWT_REFRESH_SECRET = isProduction
  ? env('JWT_REFRESH_SECRET')
  : process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_key_change_in_production';

export const JWT_REFRESH_EXPIRES_IN = (process.env.JWT_REFRESH_EXPIRES_IN ||
  '7d') as SignOptions['expiresIn'];

export const CSRF_SECRET = isProduction
  ? process.env.CSRF_SECRET || env('JWT_SECRET')
  : process.env.CSRF_SECRET ||
    process.env.JWT_SECRET ||
    'roommate_csrf_super_secret_key_2026_at_least_32_characters';

export const USE_SECURE_COOKIE = process.env.USE_SECURE_COOKIE === 'true' || isProduction;

export const BODY_SIZE_LIMIT = '100kb';

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173', // Local Development
  'https://roommate-app-beta.vercel.app', // Production Client Beta
  'https://roommate-app-nightly.vercel.app', // Nightly builds
];

export function getAllowedOrigins(): string[] {
  const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configuredOrigins.length > 0) {
    return Array.from(new Set(configuredOrigins));
  }

  return [...DEFAULT_ALLOWED_ORIGINS];
}

export interface OAuthProviderConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

export function getOAuthFrontendUrl(): string {
  const configured = process.env.OAUTH_FRONTEND_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return getAllowedOrigins()[0] || 'http://localhost:5173';
}

export function getOAuthCallbackUrl(provider: 'google' | 'github'): string {
  const baseUrl = (
    process.env.OAUTH_CALLBACK_BASE_URL?.trim() || 'http://localhost:5173/api'
  ).replace(/\/+$/, '');
  return `${baseUrl}/auth/oauth/${provider}/callback`;
}

export function getOAuthProviderConfig(provider: 'google' | 'github'): OAuthProviderConfig | null {
  if (provider === 'google') {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) return null;
    return { clientId, clientSecret, callbackUrl: getOAuthCallbackUrl('google') };
  }

  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret, callbackUrl: getOAuthCallbackUrl('github') };
}
