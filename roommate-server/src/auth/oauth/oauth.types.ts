import { OAuthProvider } from '@generated/prisma/client';

export type OAuthProviderKey = 'google' | 'github';

export function parseOAuthProvider(raw: string | undefined): OAuthProviderKey | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'google' || normalized === 'github') {
    return normalized;
  }
  return null;
}

export function toPrismaOAuthProvider(provider: OAuthProviderKey): OAuthProvider {
  return provider === 'google' ? OAuthProvider.GOOGLE : OAuthProvider.GITHUB;
}

export interface NormalizedOAuthIdentity {
  provider: OAuthProviderKey;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

export interface OAuthStatePayload {
  provider: OAuthProviderKey;
  codeVerifier: string;
  nonce?: string;
  rememberMe: boolean;
}

export interface OAuthHandoffPayload {
  userId: string;
  rememberMe: boolean;
}
