import { describe, expect, it, vi } from "vitest";
import type { Response } from "express";
import {
  getRefreshTokenCookieOptions,
  refreshTokenSetter,
  clearRefreshTokenCookie,
} from "../../auth/refreshTokenSetter";

describe("login persistence cookies", () => {
  it("uses session cookies unless explicitly remembered", () => {
    expect(getRefreshTokenCookieOptions(false)).not.toHaveProperty("maxAge");
    expect(getRefreshTokenCookieOptions(false).httpOnly).toBe(true);
  });

  it("retains the seven day lifetime for remembered sessions", () => {
    expect(getRefreshTokenCookieOptions(true).maxAge).toBe(604800000);
    expect(getRefreshTokenCookieOptions(true).httpOnly).toBe(true);
  });

  it("clears the cookie without a persistent lifetime", () => {
    const response = { cookie: vi.fn(), clearCookie: vi.fn() };
    refreshTokenSetter(response as unknown as Response, "test-token", true);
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
