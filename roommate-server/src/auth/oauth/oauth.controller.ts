import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import {
  getOAuthCallbackUrl,
  getOAuthFrontendUrl,
  getOAuthProviderConfig,
  USE_SECURE_COOKIE,
} from '@common/config';
import { ApiResponse } from '@common/utils/ApiResponse';
import { createModuleLogger } from '@common/utils/logger';
import { refreshTokenSetter } from '@src/auth/refreshTokenSetter';
import { OAuthService } from './oauth.service';
import { OAUTH_STATE_TTL_SECONDS } from './oauthStateStore';
import { parseOAuthProvider } from './oauth.types';

const logger = createModuleLogger('oauth-controller');
const OAUTH_STATE_COOKIE = 'oauth_state';
const isProduction = process.env.NODE_ENV === 'production';

function getStateCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction || USE_SECURE_COOKIE,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: OAUTH_STATE_TTL_SECONDS * 1000,
  };
}

export class OAuthController {
  static async start(request: Request, response: Response) {
    const rawProvider = Array.isArray(request.params.provider)
      ? request.params.provider[0]
      : request.params.provider;
    const provider = parseOAuthProvider(rawProvider);
    if (!provider) {
      return response
        .status(StatusCodes.BAD_REQUEST)
        .json(ApiResponse.error('Unsupported OAuth provider', StatusCodes.BAD_REQUEST));
    }

    if (!getOAuthProviderConfig(provider)) {
      return response
        .status(StatusCodes.SERVICE_UNAVAILABLE)
        .json(
          ApiResponse.error(
            `OAuth provider "${provider}" is not configured`,
            StatusCodes.SERVICE_UNAVAILABLE
          )
        );
    }

    try {
      const rememberMe = request.query.rememberMe === 'true';
      const { authorizationUrl, state } = await OAuthService.startFlow(provider, rememberMe);

      response.cookie(OAUTH_STATE_COOKIE, state, getStateCookieOptions());
      return response.redirect(StatusCodes.MOVED_TEMPORARILY, authorizationUrl);
    } catch (error) {
      logger.error({ err: error, provider }, 'Failed to start OAuth flow');
      return response
        .status(StatusCodes.INTERNAL_SERVER_ERROR)
        .json(ApiResponse.error('Unable to start OAuth sign-in'));
    }
  }

  static async callback(request: Request, response: Response) {
    const rawProvider = Array.isArray(request.params.provider)
      ? request.params.provider[0]
      : request.params.provider;
    const provider = parseOAuthProvider(rawProvider);
    const { maxAge: _maxAge, ...clearOptions } = getStateCookieOptions();
    const cookieState = request.cookies?.[OAUTH_STATE_COOKIE] as string | undefined;
    response.clearCookie(OAUTH_STATE_COOKIE, clearOptions);

    if (!provider) {
      return response.redirect(
        StatusCodes.MOVED_TEMPORARILY,
        `${getOAuthFrontendUrl()}/auth/callback?error=unsupported_provider`
      );
    }

    const callbackBase = new URL(getOAuthCallbackUrl(provider));
    const queryIndex = request.originalUrl.indexOf('?');
    if (queryIndex !== -1) {
      callbackBase.search = request.originalUrl.slice(queryIndex);
    }

    const { redirectUrl } = await OAuthService.handleCallback(provider, callbackBase, cookieState);
    return response.redirect(StatusCodes.MOVED_TEMPORARILY, redirectUrl);
  }

  static async complete(request: Request, response: Response) {
    const sessionId = request.headers['x-session-id'] as string | undefined;
    const code = typeof request.body?.code === 'string' ? request.body.code : '';

    if (!sessionId) {
      return response
        .status(StatusCodes.BAD_REQUEST)
        .json(ApiResponse.error('Session ID is required', StatusCodes.BAD_REQUEST));
    }

    if (!code) {
      return response
        .status(StatusCodes.BAD_REQUEST)
        .json(ApiResponse.error('OAuth code is required', StatusCodes.BAD_REQUEST));
    }

    const result = await OAuthService.completeHandoff(code, sessionId);

    if (result.status !== StatusCodes.OK || !result.data || !('refreshToken' in result.data)) {
      return response.status(result.status).json(result);
    }

    const { refreshToken, ...publicData } = result.data;
    refreshTokenSetter(response, refreshToken, Boolean(publicData.rememberMe));

    return response.status(StatusCodes.OK).json(ApiResponse.success(publicData, result.message));
  }
}
