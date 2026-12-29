import * as client from 'openid-client';
import { getOAuthProviderConfig, OAuthProviderConfig } from '@common/config';
import { NormalizedOAuthIdentity, OAuthProviderKey } from './oauth.types';

const GOOGLE_ISSUER = new URL('https://accounts.google.com');

let cachedGoogleConfig: { clientId: string; config: client.Configuration } | null = null;

async function getGoogleConfiguration(
  providerConfig: OAuthProviderConfig
): Promise<client.Configuration> {
  if (cachedGoogleConfig && cachedGoogleConfig.clientId === providerConfig.clientId) {
    return cachedGoogleConfig.config;
  }

  const config = await client.discovery(
    GOOGLE_ISSUER,
    providerConfig.clientId,
    providerConfig.clientSecret
  );
  cachedGoogleConfig = { clientId: providerConfig.clientId, config };
  return config;
}

function getGitHubConfiguration(providerConfig: OAuthProviderConfig): client.Configuration {
  return new client.Configuration(
    {
      issuer: 'https://github.com',
      authorization_endpoint: 'https://github.com/login/oauth/authorize',
      token_endpoint: 'https://github.com/login/oauth/access_token',
    },
    providerConfig.clientId,
    providerConfig.clientSecret,
    client.ClientSecretPost(providerConfig.clientSecret)
  );
}

interface GitHubUserResponse {
  id: number;
  name?: string | null;
  login?: string;
  email?: string | null;
}

interface GitHubEmailResponse {
  email: string;
  primary: boolean;
  verified: boolean;
}

async function fetchGitHubIdentity(accessToken: string): Promise<NormalizedOAuthIdentity> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RoomMate-App',
  };

  const userRes = await fetch('https://api.github.com/user', { headers });
  if (!userRes.ok) {
    throw new Error(`GitHub user fetch failed with status ${userRes.status}`);
  }
  const user = (await userRes.json()) as GitHubUserResponse;

  const emailsRes = await fetch('https://api.github.com/user/emails', { headers });
  let email = user.email?.trim() || '';
  let emailVerified = false;

  if (emailsRes.ok) {
    const emails = (await emailsRes.json()) as GitHubEmailResponse[];
    const primaryVerified = emails.find((e) => e.primary && e.verified);
    const anyVerified = emails.find((e) => e.verified);
    if (primaryVerified) {
      email = primaryVerified.email;
      emailVerified = true;
    } else if (anyVerified) {
      email = anyVerified.email;
      emailVerified = true;
    }
  }

  return {
    provider: 'github',
    providerUserId: String(user.id),
    email,
    emailVerified,
    name: user.name?.trim() || user.login?.trim() || 'RoomMate User',
  };
}

export class OAuthProviderClient {
  static async createAuthorizationRequest(provider: OAuthProviderKey): Promise<{
    authorizationUrl: string;
    state: string;
    codeVerifier: string;
    nonce?: string;
  }> {
    const providerConfig = getOAuthProviderConfig(provider);
    if (!providerConfig) {
      throw new Error(`OAuth provider "${provider}" is not configured`);
    }

    const codeVerifier = client.randomPKCECodeVerifier();
    const codeChallenge = await client.calculatePKCECodeChallenge(codeVerifier);
    const state = client.randomState();

    if (provider === 'google') {
      const config = await getGoogleConfiguration(providerConfig);
      const nonce = client.randomNonce();
      const url = client.buildAuthorizationUrl(config, {
        redirect_uri: providerConfig.callbackUrl,
        scope: 'openid email profile',
        state,
        nonce,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      });

      return {
        authorizationUrl: url.href,
        state,
        codeVerifier,
        nonce,
      };
    }

    const config = getGitHubConfiguration(providerConfig);
    const url = client.buildAuthorizationUrl(config, {
      redirect_uri: providerConfig.callbackUrl,
      scope: 'read:user user:email',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return {
      authorizationUrl: url.href,
      state,
      codeVerifier,
    };
  }

  static async exchangeCodeAndGetIdentity(
    provider: OAuthProviderKey,
    currentUrl: URL,
    params: {
      expectedState: string;
      codeVerifier: string;
      expectedNonce?: string;
    }
  ): Promise<NormalizedOAuthIdentity> {
    const providerConfig = getOAuthProviderConfig(provider);
    if (!providerConfig) {
      throw new Error(`OAuth provider "${provider}" is not configured`);
    }

    if (provider === 'google') {
      const config = await getGoogleConfiguration(providerConfig);
      const tokens = await client.authorizationCodeGrant(config, currentUrl, {
        expectedState: params.expectedState,
        expectedNonce: params.expectedNonce,
        pkceCodeVerifier: params.codeVerifier,
      });

      const claims = tokens.claims();
      if (!claims || !claims.sub || typeof claims.email !== 'string') {
        throw new Error('Google ID token missing required claims');
      }

      return {
        provider: 'google',
        providerUserId: String(claims.sub),
        email: claims.email,
        emailVerified: Boolean(claims.email_verified),
        name:
          typeof claims.name === 'string' && claims.name.trim()
            ? claims.name.trim()
            : claims.email.split('@')[0],
      };
    }

    const config = getGitHubConfiguration(providerConfig);
    const tokens = await client.authorizationCodeGrant(config, currentUrl, {
      expectedState: params.expectedState,
      pkceCodeVerifier: params.codeVerifier,
    });

    // Access token is used solely in memory to fetch identity and is never persisted.
    return await fetchGitHubIdentity(tokens.access_token);
  }
}
