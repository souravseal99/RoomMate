import { describe, it, expect } from "vitest";
import {
  buildSessionMetadata,
  getApproxLocation,
  getClientIp,
  parseUserAgent,
  sanitizeClientIp,
} from "@src/auth/deviceInfo";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const MAC_CHROME_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
const ANDROID_TABLET_UA =
  "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
const WINDOWS_EDGE_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 Edg/128.0.0.0";

describe("parseUserAgent", () => {
  it("parses an iPhone Safari user agent", () => {
    expect(parseUserAgent(IPHONE_UA)).toEqual({
      deviceType: "Mobile",
      browser: "Safari",
      os: "iOS",
    });
  });

  it("parses a macOS Chrome user agent", () => {
    expect(parseUserAgent(MAC_CHROME_UA)).toEqual({
      deviceType: "Desktop",
      browser: "Chrome",
      os: "macOS",
    });
  });

  it("treats Android without Mobile as a tablet", () => {
    expect(parseUserAgent(ANDROID_TABLET_UA)).toEqual({
      deviceType: "Tablet",
      browser: "Chrome",
      os: "Android",
    });
  });

  it("detects Edge before Chrome", () => {
    expect(parseUserAgent(WINDOWS_EDGE_UA)).toEqual({
      deviceType: "Desktop",
      browser: "Edge",
      os: "Windows",
    });
  });

  it("returns safe unknown values for missing or empty agents", () => {
    expect(parseUserAgent(null)).toEqual({
      deviceType: "Unknown",
      browser: "Unknown",
      os: "Unknown",
    });
    expect(parseUserAgent("")).toEqual({
      deviceType: "Unknown",
      browser: "Unknown",
      os: "Unknown",
    });
  });
});

describe("sanitizeClientIp", () => {
  it("accepts valid IPv4 and IPv6 addresses", () => {
    expect(sanitizeClientIp("203.0.113.5")).toBe("203.0.113.5");
    expect(sanitizeClientIp("2001:db8::1")).toBe("2001:db8::1");
  });

  it("rejects invalid values", () => {
    expect(sanitizeClientIp("999.1.1.1")).toBeNull();
    expect(sanitizeClientIp("not-an-ip")).toBeNull();
    expect(sanitizeClientIp("1.2.3.4; DROP TABLE")).toBeNull();
    expect(sanitizeClientIp(undefined)).toBeNull();
    expect(sanitizeClientIp("1".repeat(100))).toBeNull();
  });
});

describe("getClientIp", () => {
  it("uses the first valid forwarded address", () => {
    expect(getClientIp({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" })).toBe(
      "203.0.113.5",
    );
  });

  it("skips invalid forwarded entries", () => {
    expect(getClientIp({ "x-forwarded-for": "garbage, 203.0.113.5" })).toBe(
      "203.0.113.5",
    );
  });

  it("falls back to x-real-ip", () => {
    expect(getClientIp({ "x-real-ip": "198.51.100.9" })).toBe("198.51.100.9");
  });

  it("returns null when no valid address exists", () => {
    expect(getClientIp({})).toBeNull();
  });
});

describe("getApproxLocation", () => {
  it("combines city and country from proxy headers", () => {
    expect(
      getApproxLocation({ "cf-ipcity": "Mumbai", "cf-ipcountry": "IN" }),
    ).toBe("Mumbai, IN");
  });

  it("supports Vercel headers and sanitizes values", () => {
    expect(
      getApproxLocation({
        "x-vercel-ip-city": "New\nYork",
        "x-vercel-ip-country": "US",
      }),
    ).toBe("New York, US");
  });

  it("returns null when no location headers exist", () => {
    expect(getApproxLocation({})).toBeNull();
  });
});

describe("buildSessionMetadata", () => {
  it("builds metadata from request headers", () => {
    const metadata = buildSessionMetadata({
      headers: {
        "user-agent": MAC_CHROME_UA,
        "x-forwarded-for": "203.0.113.5",
        "cf-ipcity": "Mumbai",
        "cf-ipcountry": "IN",
      },
    });

    expect(metadata.deviceType).toBe("Desktop");
    expect(metadata.browser).toBe("Chrome");
    expect(metadata.os).toBe("macOS");
    expect(metadata.ipAddress).toBe("203.0.113.5");
    expect(metadata.approxLocation).toBe("Mumbai, IN");
    expect(metadata.lastActiveAt).toBeInstanceOf(Date);
  });
});
