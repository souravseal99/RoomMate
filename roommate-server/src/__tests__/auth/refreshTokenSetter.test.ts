import { describe, expect, it, vi } from "vitest";
import type { Response } from "express";
import {
  clearRefreshTokenCookie,
  getRefreshTokenCookieOptions,
  REFRESH_TOKEN_COOKIE_NAME,
  refreshTokenSetter,
} from "@src/auth/refreshTokenSetter";

describe("login persistence cookies", () => {
  it("sets a seven day Max-Age only when rememberMe is true", () => {
    const persistentOpts = getRefreshTokenCookieOptions(true);
    expect(persistentOpts.maxAge).toBe(604800000);
    expect(persistentOpts.httpOnly).toBe(true);

    const sessionOpts = getRefreshTokenCookieOptions(false);
    expect(sessionOpts.maxAge).toBeUndefined();
    expect(sessionOpts.httpOnly).toBe(true);
  });

  it("preserves rememberMe policy when setting cookies and clears without Max-Age", () => {
    const response = { cookie: vi.fn(), clearCookie: vi.fn() };

    refreshTokenSetter(response as unknown as Response, "persistent-tok", true);
    expect(response.cookie).toHaveBeenCalledWith(
      REFRESH_TOKEN_COOKIE_NAME,
      "persistent-tok",
      expect.objectContaining({ httpOnly: true, maxAge: 604800000 }),
    );

    refreshTokenSetter(response as unknown as Response, "ephemeral-tok", false);
    expect(response.cookie).toHaveBeenCalledWith(
      REFRESH_TOKEN_COOKIE_NAME,
      "ephemeral-tok",
      expect.not.objectContaining({ maxAge: expect.anything() }),
    );

    clearRefreshTokenCookie(response as unknown as Response);
    expect(response.clearCookie).toHaveBeenCalledWith(
      REFRESH_TOKEN_COOKIE_NAME,
      expect.not.objectContaining({ maxAge: expect.anything() }),
    );
  });
});
