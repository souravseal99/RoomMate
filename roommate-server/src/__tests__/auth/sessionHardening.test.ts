import { describe, expect, it } from "vitest";
import {
  computeInitialSessionBounds,
  computeRenewedExpiry,
  getSessionPolicy,
} from "@src/auth/sessionPolicy";
import { hashRefreshToken, hashesMatch } from "@src/auth/tokenCrypto";

describe("sessionPolicy & tokenCrypto", () => {
  it("caps renewed expiry at maxExpiresAt for both persistent and ephemeral sessions", () => {
    const now = new Date("2026-12-22T00:00:00.000Z");
    const persistent = getSessionPolicy(true);
    const bounds = computeInitialSessionBounds(persistent, now);
    expect(bounds.expiresAt.getTime() - now.getTime()).toBe(
      7 * 24 * 60 * 60 * 1000,
    );
    expect(bounds.maxExpiresAt.getTime() - now.getTime()).toBe(
      30 * 24 * 60 * 60 * 1000,
    );

    const nearCap = new Date(now.getTime() + 60 * 60 * 1000);
    expect(computeRenewedExpiry(persistent, now, nearCap).getTime()).toBe(
      nearCap.getTime(),
    );

    const ephemeral = getSessionPolicy(false);
    expect(ephemeral.cookieMaxAgeMs).toBeUndefined();
    expect(ephemeral.maxTtlMs).toBe(24 * 60 * 60 * 1000);
  });

  it("hashes refresh tokens deterministically and compares in constant time", () => {
    const hashA = hashRefreshToken("jwt-token-a");
    const hashB = hashRefreshToken("jwt-token-b");

    expect(hashA).not.toBe("jwt-token-a");
    expect(hashesMatch(hashA, hashRefreshToken("jwt-token-a"))).toBe(true);
    expect(hashesMatch(hashA, hashB)).toBe(false);
    expect(hashesMatch(hashA, "short")).toBe(false);
  });
});
