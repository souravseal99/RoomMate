import crypto from 'crypto';
import { StatusCodes } from 'http-status-codes';
import { getOAuthFrontendUrl } from '@common/config';
import { ApiResponse } from '@common/utils/ApiResponse';
import { generateTokens } from '@common/utils/jwtHandler';
import { createModuleLogger } from '@common/utils/logger';
import { UserRepo } from '@src/users/user.repo';
import { SessionRepo } from '@src/auth/session.repo';
import { computeInitialSessionBounds, getSessionPolicy } from '@src/auth/sessionPolicy';
import { hashRefreshToken } from '@src/auth/tokenCrypto';
import { UserLoginResponse } from '@src/auth/types/UserLoginResponse';
import { OAuthProviderClient } from './oauth.provider';
import { OAuthRepo } from './oauth.repo';
import { OAuthStateStore } from './oauthStateStore';
import { OAuthProviderKey, toPrismaOAuthProvider } from './oauth.types';

const logger = createModuleLogger('oauth');

function buildFrontendCallbackUrl(params: Record<string, string>): string {
  const url = new URL('/auth/callback', `${getOAuthFrontendUrl()}/`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

export class OAuthService {
  static async startFlow(
    provider: OAuthProviderKey,
    rememberMe = false
  ): Promise<{ authorizationUrl: string; state: string }> {
    const authRequest = await OAuthProviderClient.createAuthorizationRequest(provider);

    await OAuthStateStore.saveState(authRequest.state, {
      provider,
      codeVerifier: authRequest.codeVerifier,
      nonce: authRequest.nonce,
      rememberMe,
    });

    return {
      authorizationUrl: authRequest.authorizationUrl,
      state: authRequest.state,
    };
  }

  static async handleCallback(
    provider: OAuthProviderKey,
    currentUrl: URL,
    cookieState?: string
  ): Promise<{ redirectUrl: string }> {
    const queryError = currentUrl.searchParams.get('error');
    if (queryError) {
      return { redirectUrl: buildFrontendCallbackUrl({ error: 'oauth_cancelled' }) };
    }

    const queryState = currentUrl.searchParams.get('state');
    if (!queryState || !cookieState || queryState !== cookieState) {
      return { redirectUrl: buildFrontendCallbackUrl({ error: 'invalid_oauth_state' }) };
    }

    const storedState = await OAuthStateStore.consumeState(queryState);
    if (!storedState || storedState.provider !== provider) {
      return { redirectUrl: buildFrontendCallbackUrl({ error: 'invalid_oauth_state' }) };
    }

    try {
      const identity = await OAuthProviderClient.exchangeCodeAndGetIdentity(provider, currentUrl, {
        expectedState: queryState,
        codeVerifier: storedState.codeVerifier,
        expectedNonce: storedState.nonce,
      });

      if (!identity.email || !identity.emailVerified) {
        return { redirectUrl: buildFrontendCallbackUrl({ error: 'email_not_verified' }) };
      }

      const prismaProvider = toPrismaOAuthProvider(provider);
      const existingAccount = await OAuthRepo.findAccountWithUser(
        prismaProvider,
        identity.providerUserId
      );

      let userId: string;
      if (existingAccount) {
        userId = existingAccount.userId;
      } else {
        const normalizedEmail = identity.email.trim().toLowerCase();
        const existingUser = await UserRepo.getUserByEmail(normalizedEmail);
        if (existingUser) {
          // Security: never auto-link accounts solely by matching email.
          return {
            redirectUrl: buildFrontendCallbackUrl({ error: 'account_exists_use_password' }),
          };
        }

        const createdUser = await OAuthRepo.createUserWithOAuthAccount({
          name: identity.name,
          email: normalizedEmail,
          provider: prismaProvider,
          providerUserId: identity.providerUserId,
        });
        userId = createdUser.userId;
      }

      const handoffCode = crypto.randomBytes(32).toString('hex');
      await OAuthStateStore.saveHandoff(handoffCode, {
        userId,
        rememberMe: storedState.rememberMe,
      });

      return { redirectUrl: buildFrontendCallbackUrl({ code: handoffCode }) };
    } catch (error) {
      logger.error({ err: error, provider }, 'OAuth callback failed');
      return { redirectUrl: buildFrontendCallbackUrl({ error: 'oauth_failed' }) };
    }
  }

  static async completeHandoff(
    handoffCode: string,
    sessionId: string
  ): Promise<UserLoginResponse | ApiResponse> {
    const trimmedCode = handoffCode.trim();
    if (!trimmedCode) {
      return ApiResponse.error('Invalid or expired OAuth sign-in code', StatusCodes.UNAUTHORIZED);
    }

    const handoff = await OAuthStateStore.consumeHandoff(trimmedCode);
    if (!handoff) {
      return ApiResponse.error('Invalid or expired OAuth sign-in code', StatusCodes.UNAUTHORIZED);
    }

    const user = await UserRepo.getUserById(handoff.userId);
    if (!user) {
      return ApiResponse.error('User not found', StatusCodes.NOT_FOUND);
    }

    const { accessToken, refreshToken } = generateTokens({
      userId: user.userId,
    });

    const policy = getSessionPolicy(handoff.rememberMe);
    const { expiresAt, maxExpiresAt } = computeInitialSessionBounds(policy, new Date());

    await SessionRepo.upsertSession(
      sessionId,
      user.userId,
      hashRefreshToken(refreshToken),
      expiresAt,
      policy.rememberMe,
      maxExpiresAt
    );

    return ApiResponse.success(
      {
        userId: user.userId,
        accessToken,
        refreshToken,
        name: user.name,
        email: user.email,
        rememberMe: policy.rememberMe,
      },
      `Welcome to Roommate ${user.name}`
    );
  }
}
