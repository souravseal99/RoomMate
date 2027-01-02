export type DeviceType = "Mobile" | "Tablet" | "Desktop" | "Unknown";

export interface ParsedUserAgent {
  deviceType: DeviceType;
  browser: string;
  os: string;
}

export interface SessionMetadata {
  deviceType: DeviceType;
  browser: string;
  os: string;
  ipAddress: string | null;
  approxLocation: string | null;
  lastActiveAt: Date;
}

type HeaderMap = Record<string, string | string[] | undefined>;

function headerValue(headers: HeaderMap, name: string): string | undefined {
  const raw = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(raw)) {
    return raw[0];
  }
  return typeof raw === "string" ? raw : undefined;
}

export function parseUserAgent(userAgent?: string | null): ParsedUserAgent {
  const ua = typeof userAgent === "string" ? userAgent : "";

  let os = "Unknown";
  if (/Windows Phone/i.test(ua)) {
    os = "Windows Phone";
  } else if (/iPhone|iPod/i.test(ua)) {
    os = "iOS";
  } else if (/iPad/i.test(ua)) {
    os = "iPadOS";
  } else if (/Android/i.test(ua)) {
    os = "Android";
  } else if (/Windows NT/i.test(ua)) {
    os = "Windows";
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = "macOS";
  } else if (/CrOS/i.test(ua)) {
    os = "ChromeOS";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
  }

  let deviceType: DeviceType = "Unknown";
  if (/iPad/i.test(ua) || /Tablet/i.test(ua)) {
    deviceType = "Tablet";
  } else if (/Android/i.test(ua) && !/Mobile/i.test(ua)) {
    deviceType = "Tablet";
  } else if (/Mobi|iPhone|iPod|Windows Phone|Android/i.test(ua)) {
    deviceType = "Mobile";
  } else if (/Windows NT|Macintosh|Mac OS X|X11|Linux|CrOS/i.test(ua)) {
    deviceType = "Desktop";
  }

  let browser = "Unknown";
  if (/Edg(?:e|A|iOS)?\//i.test(ua)) {
    browser = "Edge";
  } else if (/OPR\/|Opera/i.test(ua)) {
    browser = "Opera";
  } else if (/SamsungBrowser\//i.test(ua)) {
    browser = "Samsung Internet";
  } else if (/Chrome\/|CriOS\//i.test(ua)) {
    browser = "Chrome";
  } else if (/Firefox\/|FxiOS\//i.test(ua)) {
    browser = "Firefox";
  } else if (/Version\/[\d.]+.*Safari\//i.test(ua)) {
    browser = "Safari";
  } else if (/MSIE|Trident/i.test(ua)) {
    browser = "Internet Explorer";
  }

  return { deviceType, browser, os };
}

export function sanitizeClientIp(raw?: string | null): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const ip = raw.trim();
  if (ip.length === 0 || ip.length > 45) {
    return null;
  }

  const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip);
  if (isIpv4) {
    const valid = ip.split(".").every((octet) => {
      const n = Number(octet);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
    return valid ? ip : null;
  }

  const isIpv6 = /^[0-9a-fA-F:]+$/.test(ip) && ip.split(":").length >= 3;
  return isIpv6 ? ip : null;
}

export function getClientIp(headers: HeaderMap): string | null {
  const forwarded = headerValue(headers, "x-forwarded-for");
  if (forwarded) {
    for (const part of forwarded.split(",")) {
      const ip = sanitizeClientIp(part);
      if (ip) {
        return ip;
      }
    }
  }
  return sanitizeClientIp(headerValue(headers, "x-real-ip"));
}

function sanitizeLocationPart(value?: string): string {
  if (!value) {
    return "";
  }
  return value
    .replace(/[\r\n\t<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

export function getApproxLocation(headers: HeaderMap): string | null {
  const city = sanitizeLocationPart(
    headerValue(headers, "cf-ipcity") ??
      headerValue(headers, "x-vercel-ip-city"),
  );
  const country = sanitizeLocationPart(
    headerValue(headers, "cf-ipcountry") ??
      headerValue(headers, "x-vercel-ip-country"),
  );

  const parts = [city, country].filter(Boolean);
  if (parts.length === 0) {
    return null;
  }
  return parts.join(", ");
}

export function buildSessionMetadata(request: {
  headers?: HeaderMap;
}): SessionMetadata {
  const headers = request.headers ?? {};
  const parsed = parseUserAgent(headerValue(headers, "user-agent"));
  return {
    ...parsed,
    ipAddress: getClientIp(headers),
    approxLocation: getApproxLocation(headers),
    lastActiveAt: new Date(),
  };
}
