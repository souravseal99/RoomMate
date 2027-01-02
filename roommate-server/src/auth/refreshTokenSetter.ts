import { CookieOptions, Response } from 'express';
import { SessionPolicy, getSessionPolicy } from './sessionPolicy';

const isProduction = process.env.NODE_ENV === 'production';
const useSecureCookie = process.env.USE_SECURE_COOKIE === 'true';

export const REFRESH_TOKEN_COOKIE_NAME = 'refreshToken';

function resolveSameSite(): 'lax' | 'none' | 'strict' {
  const configured = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  if (configured === 'none' || configured === 'strict' || configured === 'lax') {
    return configured;
  }
  return 'lax';
}

export const getRefreshTokenCookieOptions = (
  rememberMeOrPolicy: boolean | SessionPolicy = false
): CookieOptions => {
  const policy =
    typeof rememberMeOrPolicy === 'boolean'
      ? getSessionPolicy(rememberMeOrPolicy)
      : rememberMeOrPolicy;

  const options: CookieOptions = {
    httpOnly: true,
    secure: isProduction || useSecureCookie,
    sameSite: resolveSameSite(),
    path: '/',
  };

  if (policy.cookieMaxAgeMs !== undefined) {
    options.maxAge = policy.cookieMaxAgeMs;
  }

  return options;
};

export const refreshTokenSetter = (
  response: Response,
  refreshToken: string,
  rememberMeOrPolicy: boolean | SessionPolicy = false
) => {
  response.cookie(
    REFRESH_TOKEN_COOKIE_NAME,
    refreshToken,
    getRefreshTokenCookieOptions(rememberMeOrPolicy)
  );
};

export const clearRefreshTokenCookie = (response: Response) => {
  const { maxAge: _maxAge, ...clearOptions } = getRefreshTokenCookieOptions(false);
  response.clearCookie(REFRESH_TOKEN_COOKIE_NAME, clearOptions);
};

export default refreshTokenSetter;
