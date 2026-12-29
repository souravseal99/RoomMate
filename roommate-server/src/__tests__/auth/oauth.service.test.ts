import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { OAuthProvider, User } from '@generated/prisma/client';
import { OAuthService } from '@src/auth/oauth/oauth.service';
import { OAuthStateStore } from '@src/auth/oauth/oauthStateStore';
import { OAuthRepo } from '@src/auth/oauth/oauth.repo';
import { OAuthProviderClient } from '@src/auth/oauth/oauth.provider';
import { UserRepo } from '@src/users/user.repo';
import { SessionRepo } from '@src/auth/session.repo';
import { generateTokens } from '@common/utils/jwtHandler';
import { hashRefreshToken } from '@src/auth/tokenCrypto';

vi.mock('@src/auth/oauth/oauthStateStore');
vi.mock('@src/auth/oauth/oauth.repo');
vi.mock('@src/auth/oauth/oauth.provider');
vi.mock('@src/users/user.repo');
vi.mock('@src/auth/session.repo');
vi.mock('@common/utils/jwtHandler');

vi.mock('@common/config', () => ({
  getOAuthFrontendUrl: () => 'http://localhost:5173',
  getOAuthProviderConfig: (provider: string) =>
    provider === 'google' || provider === 'github'
      ? {
          clientId: `${provider}-id`,
          clientSecret: `${provider}-secret`,
          callbackUrl: `http://localhost:5173/api/auth/oauth/${provider}/callback`,
        }
      : null,
}));

describe('OAuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('startFlow', () => {
    it('returns authorization URL and saves PKCE state', async () => {
      vi.mocked(OAuthProviderClient.createAuthorizationRequest).mockResolvedValue({
        authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth?state=test',
        state: 'state-123',
        codeVerifier: 'verifier-123',
        nonce: 'nonce-123',
      });
      vi.mocked(OAuthStateStore.saveState).mockResolvedValue();

      const result = await OAuthService.startFlow('google', true);

      expect(OAuthStateStore.saveState).toHaveBeenCalledWith('state-123', {
        provider: 'google',
        codeVerifier: 'verifier-123',
        nonce: 'nonce-123',
        rememberMe: true,
      });
      expect(result).toEqual({
        authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth?state=test',
        state: 'state-123',
      });
    });
  });

  describe('handleCallback', () => {
    const baseUrl = new URL('http://localhost:5173/api/auth/oauth/google/callback?code=c&state=s1');

    it('rejects callback when state cookie does not match query state', async () => {
      const result = await OAuthService.handleCallback('google', baseUrl, 's-other');

      expect(OAuthStateStore.consumeState).not.toHaveBeenCalled();
      expect(result.redirectUrl).toBe(
        'http://localhost:5173/auth/callback?error=invalid_oauth_state'
      );
    });

    it('rejects callback when state is expired or already consumed', async () => {
      vi.mocked(OAuthStateStore.consumeState).mockResolvedValue(null);

      const result = await OAuthService.handleCallback('google', baseUrl, 's1');

      expect(result.redirectUrl).toBe(
        'http://localhost:5173/auth/callback?error=invalid_oauth_state'
      );
    });

    it('rejects unverified provider email', async () => {
      vi.mocked(OAuthStateStore.consumeState).mockResolvedValue({
        provider: 'google',
        codeVerifier: 'v1',
        nonce: 'n1',
        rememberMe: false,
      });
      vi.mocked(OAuthProviderClient.exchangeCodeAndGetIdentity).mockResolvedValue({
        provider: 'google',
        providerUserId: 'google-sub-1',
        email: 'user@example.com',
        emailVerified: false,
        name: 'User',
      });

      const result = await OAuthService.handleCallback('google', baseUrl, 's1');

      expect(OAuthRepo.createUserWithOAuthAccount).not.toHaveBeenCalled();
      expect(result.redirectUrl).toBe(
        'http://localhost:5173/auth/callback?error=email_not_verified'
      );
    });

    it('logs in existing linked OAuth account and returns 60s handoff code', async () => {
      const existingUser: User = {
        userId: 'user-linked',
        name: 'Linked User',
        email: 'linked@example.com',
        password: null,
        createdAt: new Date(),
      };

      vi.mocked(OAuthStateStore.consumeState).mockResolvedValue({
        provider: 'google',
        codeVerifier: 'v1',
        nonce: 'n1',
        rememberMe: true,
      });
      vi.mocked(OAuthProviderClient.exchangeCodeAndGetIdentity).mockResolvedValue({
        provider: 'google',
        providerUserId: 'google-sub-linked',
        email: 'linked@example.com',
        emailVerified: true,
        name: 'Linked User',
      });
      vi.mocked(OAuthRepo.findAccountWithUser).mockResolvedValue({
        oauthAccountId: 'oa-1',
        userId: 'user-linked',
        provider: OAuthProvider.GOOGLE,
        providerUserId: 'google-sub-linked',
        createdAt: new Date(),
        user: existingUser,
      });
      vi.mocked(OAuthStateStore.saveHandoff).mockResolvedValue();

      const result = await OAuthService.handleCallback('google', baseUrl, 's1');

      expect(UserRepo.getUserByEmail).not.toHaveBeenCalled();
      expect(OAuthStateStore.saveHandoff).toHaveBeenCalledWith(expect.any(String), {
        userId: 'user-linked',
        rememberMe: true,
      });
      expect(result.redirectUrl).toMatch(
        /^http:\/\/localhost:5173\/auth\/callback\?code=[a-f0-9]+$/
      );
    });

    it('blocks automatic email linking when password account already exists', async () => {
      const passwordUser: User = {
        userId: 'user-password',
        name: 'Existing Password User',
        email: 'taken@example.com',
        password: 'hashed_password',
        createdAt: new Date(),
      };

      vi.mocked(OAuthStateStore.consumeState).mockResolvedValue({
        provider: 'google',
        codeVerifier: 'v1',
        nonce: 'n1',
        rememberMe: false,
      });
      vi.mocked(OAuthProviderClient.exchangeCodeAndGetIdentity).mockResolvedValue({
        provider: 'google',
        providerUserId: 'google-sub-new',
        email: 'Taken@Example.com',
        emailVerified: true,
        name: 'Someone',
      });
      vi.mocked(OAuthRepo.findAccountWithUser).mockResolvedValue(null);
      vi.mocked(UserRepo.getUserByEmail).mockResolvedValue(passwordUser);

      const result = await OAuthService.handleCallback('google', baseUrl, 's1');

      expect(OAuthRepo.createUserWithOAuthAccount).not.toHaveBeenCalled();
      expect(OAuthStateStore.saveHandoff).not.toHaveBeenCalled();
      expect(result.redirectUrl).toBe(
        'http://localhost:5173/auth/callback?error=account_exists_use_password'
      );
    });

    it('creates new user with null password and OAuthAccount when identity is new', async () => {
      const newUser: User = {
        userId: 'user-new-oauth',
        name: 'New OAuth',
        email: 'new@example.com',
        password: null,
        createdAt: new Date(),
      };

      vi.mocked(OAuthStateStore.consumeState).mockResolvedValue({
        provider: 'google',
        codeVerifier: 'v1',
        nonce: 'n1',
        rememberMe: false,
      });
      vi.mocked(OAuthProviderClient.exchangeCodeAndGetIdentity).mockResolvedValue({
        provider: 'google',
        providerUserId: 'google-sub-fresh',
        email: 'New@Example.com',
        emailVerified: true,
        name: 'New OAuth',
      });
      vi.mocked(OAuthRepo.findAccountWithUser).mockResolvedValue(null);
      vi.mocked(UserRepo.getUserByEmail).mockResolvedValue(null);
      vi.mocked(OAuthRepo.createUserWithOAuthAccount).mockResolvedValue(newUser);
      vi.mocked(OAuthStateStore.saveHandoff).mockResolvedValue();

      const result = await OAuthService.handleCallback('google', baseUrl, 's1');

      expect(OAuthRepo.createUserWithOAuthAccount).toHaveBeenCalledWith({
        name: 'New OAuth',
        email: 'new@example.com',
        provider: OAuthProvider.GOOGLE,
        providerUserId: 'google-sub-fresh',
      });
      expect(result.redirectUrl).toMatch(
        /^http:\/\/localhost:5173\/auth\/callback\?code=[a-f0-9]+$/
      );
    });
  });

  describe('completeHandoff', () => {
    it('rejects missing, expired, or replayed handoff code with 401', async () => {
      vi.mocked(OAuthStateStore.consumeHandoff).mockResolvedValue(null);

      const result = await OAuthService.completeHandoff('bad-code', 'session-1');

      expect(SessionRepo.upsertSession).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Invalid or expired OAuth sign-in code',
      });
    });

    it('creates RoomMate session using existing SessionRepo and returns login-shaped payload', async () => {
      const mockUser: User = {
        userId: 'user-oauth-ok',
        name: 'OAuth Winner',
        email: 'winner@example.com',
        password: null,
        createdAt: new Date(),
      };

      vi.mocked(OAuthStateStore.consumeHandoff).mockResolvedValue({
        userId: 'user-oauth-ok',
        rememberMe: true,
      });
      vi.mocked(UserRepo.getUserById).mockResolvedValue(mockUser);
      vi.mocked(generateTokens).mockReturnValue({
        accessToken: 'access_tok',
        refreshToken: 'refresh_tok',
      });
      vi.mocked(SessionRepo.upsertSession).mockResolvedValue({} as never);

      const result = await OAuthService.completeHandoff('valid-handoff', 'session-tab-1');

      expect(SessionRepo.upsertSession).toHaveBeenCalledWith(
        'session-tab-1',
        'user-oauth-ok',
        hashRefreshToken('refresh_tok'),
        expect.any(Date),
        true,
        expect.any(Date)
      );
      expect(result).toMatchObject({
        status: StatusCodes.OK,
        message: 'Welcome to Roommate OAuth Winner',
        data: {
          userId: 'user-oauth-ok',
          name: 'OAuth Winner',
          email: 'winner@example.com',
          accessToken: 'access_tok',
          refreshToken: 'refresh_tok',
          rememberMe: true,
        },
      });
    });
  });
});
