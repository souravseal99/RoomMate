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
  it("uses the right-most valid forwarded address added by the nearest proxy", () => {
    expect(getClientIp({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" })).toBe(
      "10.0.0.1",
    );
    expect(
      getClientIp({
        "x-forwarded-for": "198.51.100.1, 203.0.113.5, 10.0.0.1",
      }),
    ).toBe("10.0.0.1");
  });

  it("skips invalid forwarded entries", () => {
    expect(getClientIp({ "x-forwarded-for": "garbage, 203.0.113.5" })).toBe(
      "203.0.113.5",
    );
    expect(getClientIp({ "x-forwarded-for": "203.0.113.5, garbage" })).toBe(
      "203.0.113.5",
    );
  });

  it("prefers single-value proxy headers", () => {
    expect(
      getClientIp({
        "cf-connecting-ip": "198.51.100.9",
        "x-real-ip": "203.0.113.5",
        "x-forwarded-for": "192.0.2.1",
      }),
    ).toBe("198.51.100.9");
    expect(
      getClientIp({
        "x-real-ip": "203.0.113.5",
        "x-forwarded-for": "192.0.2.1",
      }),
    ).toBe("203.0.113.5");
  });

  it("ignores invalid single-value headers and falls back", () => {
    expect(
      getClientIp({
        "cf-connecting-ip": "not-an-ip",
        "x-forwarded-for": "203.0.113.5",
      }),
    ).toBe("203.0.113.5");
  });

  it("returns null when no valid address exists", () => {
    expect(getClientIp({})).toBeNull();
    expect(getClientIp({ "x-forwarded-for": "garbage" })).toBeNull();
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
  it("uses proxy headers only when trustProxy is enabled", () => {
    const metadata = buildSessionMetadata(
      {
        headers: {
          "user-agent": MAC_CHROME_UA,
          "x-forwarded-for": "203.0.113.5",
          "cf-ipcity": "Mumbai",
          "cf-ipcountry": "IN",
        },
        socket: { remoteAddress: "10.0.0.2" },
      },
      { trustProxy: true },
    );

    expect(metadata.deviceType).toBe("Desktop");
    expect(metadata.browser).toBe("Chrome");
    expect(metadata.os).toBe("macOS");
    expect(metadata.ipAddress).toBe("203.0.113.5");
    expect(metadata.approxLocation).toBe("Mumbai, IN");
    expect(metadata.lastActiveAt).toBeInstanceOf(Date);
  });

  it("ignores spoofed forwarding and geo headers from direct clients", () => {
    const metadata = buildSessionMetadata({
      headers: {
        "user-agent": IPHONE_UA,
        "x-forwarded-for": "198.51.100.1",
        "x-real-ip": "198.51.100.2",
        "cf-connecting-ip": "198.51.100.3",
        "cf-ipcity": "Fake City",
        "cf-ipcountry": "XX",
        "x-vercel-ip-city": "Fake City",
        "x-vercel-ip-country": "XX",
      },
      socket: { remoteAddress: "203.0.113.9" },
    });

    expect(metadata.deviceType).toBe("Mobile");
    expect(metadata.browser).toBe("Safari");
    expect(metadata.os).toBe("iOS");
    expect(metadata.ipAddress).toBe("203.0.113.9");
    expect(metadata.approxLocation).toBeNull();
  });

  it("trusts proxy headers only by default when explicitly enabled", () => {
    const metadata = buildSessionMetadata(
      { headers: { "x-forwarded-for": "198.51.100.1" } },
      { trustProxy: false },
    );
    expect(metadata.ipAddress).toBeNull();
    expect(metadata.approxLocation).toBeNull();
  });

  it("handles missing, invalid and malicious metadata safely", () => {
    const missing = buildSessionMetadata({ headers: {} });
    expect(missing).toMatchObject({
      deviceType: "Unknown",
      browser: "Unknown",
      os: "Unknown",
      ipAddress: null,
      approxLocation: null,
    });

    const invalidProxy = buildSessionMetadata(
      {
        headers: {
          "x-forwarded-for": ["not-an-ip", "also bad"],
          "x-real-ip": "<script>alert(1)</script>",
          "cf-ipcity": "<b>Mumbai\r\n\tCity</b>",
          "cf-ipcountry": "I".repeat(100),
          "user-agent": ["\u0000".repeat(50)],
        },
        socket: { remoteAddress: "2001:db8::1" },
      },
      { trustProxy: true },
    );
    expect(invalidProxy.ipAddress).toBe("2001:db8::1");
    expect(invalidProxy.approxLocation).not.toContain("<");
    expect(invalidProxy.approxLocation).not.toContain("\n");
    expect((invalidProxy.approxLocation ?? "").length).toBeLessThanOrEqual(123);

    const longLocation = buildSessionMetadata(
      {
        headers: {
          "x-vercel-ip-city": "A".repeat(200),
          "x-vercel-ip-country": "US",
        },
        ip: "203.0.113.7",
      },
      { trustProxy: true },
    );
    expect(longLocation.approxLocation).toBe("A".repeat(60) + ", US");
  });
});
