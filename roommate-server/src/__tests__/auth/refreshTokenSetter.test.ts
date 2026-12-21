import { describe, expect, it, vi } from "vitest";
import type { Response } from "express";
import {
  getRefreshTokenCookieOptions,
  refreshTokenSetter,
  clearRefreshTokenCookie,
} from "@src/auth/refreshTokenSetter";

describe("login persistence cookies", () => {
  it("preserves the original seven day lifetime and HttpOnly protection", () => {
    expect(getRefreshTokenCookieOptions().maxAge).toBe(604800000);
    expect(getRefreshTokenCookieOptions().httpOnly).toBe(true);
  });

  it("clears the cookie without a persistent lifetime", () => {
    const response = { cookie: vi.fn(), clearCookie: vi.fn() };
    refreshTokenSetter(response as unknown as Response, "test-token");
    expect(response.cookie).toHaveBeenCalledWith(
      "refreshToken",
      "test-token",
      expect.objectContaining({ maxAge: 604800000 }),
    );
    clearRefreshTokenCookie(response as unknown as Response);
    expect(response.clearCookie).toHaveBeenCalledWith(
      "refreshToken",
      expect.not.objectContaining({ maxAge: expect.anything() }),
    );
  });
});
