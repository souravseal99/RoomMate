import { describe, it, expect, beforeEach, vi } from "vitest";
import { SessionRepo } from "@src/auth/session.repo";
import { AuthService } from "@src/auth/auth.service";
import { UserRepo } from "@src/users/user.repo";
import bcrypt from "bcrypt";
import { generateTokens } from "@common/utils/jwtHandler";
import prisma from "@common/utils/prisma";

vi.mock("@common/utils/prisma", () => ({
  default: {
    session: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      findMany: vi.fn(),
    },
  },
}));

vi.mock("@src/users/user.repo");
vi.mock("bcrypt");
vi.mock("@common/utils/jwtHandler");
vi.mock("@common/config", () => ({
  BCRYPT_SALT_ROUNDS: 10,
  JWT_REFRESH_EXPIRES_IN: "7d",
}));

const metadata = {
  deviceType: "Mobile" as const,
  browser: "Safari",
  os: "iOS",
  ipAddress: "203.0.113.5",
  approxLocation: "Mumbai, IN",
  lastActiveAt: new Date("2027-01-02T10:00:00Z"),
};

describe("SessionRepo device metadata", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("persists device and location metadata when provided", async () => {
    vi.mocked(prisma.session.create).mockResolvedValue({} as never);

    await SessionRepo.createSession(
      "session-1",
      "user-1",
      "refresh-1",
      new Date("2027-01-09T10:00:00Z"),
      false,
      new Date("2027-01-09T10:00:00Z"),
      metadata,
    );

    expect(prisma.session.create).toHaveBeenCalledWith({
      data: {
        sessionId: "session-1",
        userId: "user-1",
        refreshToken: "refresh-1",
        expiresAt: new Date("2027-01-09T10:00:00Z"),
        rememberMe: false,
        maxExpiresAt: new Date("2027-01-09T10:00:00Z"),
        deviceType: "Mobile",
        browser: "Safari",
        os: "iOS",
        ipAddress: "203.0.113.5",
        approxLocation: "Mumbai, IN",
        lastActiveAt: metadata.lastActiveAt,
      },
    });
  });

  it("keeps legacy create behavior when metadata is missing", async () => {
    vi.mocked(prisma.session.create).mockResolvedValue({} as never);

    await SessionRepo.createSession(
      "session-1",
      "user-1",
      "refresh-1",
      new Date("2027-01-09T10:00:00Z"),
    );

    expect(prisma.session.create).toHaveBeenCalledWith({
      data: {
        sessionId: "session-1",
        userId: "user-1",
        refreshToken: "refresh-1",
        expiresAt: new Date("2027-01-09T10:00:00Z"),
        rememberMe: false,
        maxExpiresAt: new Date("2027-01-09T10:00:00Z"),
      },
    });
  });

  it("returns metadata fields and marks the current session", async () => {
    vi.mocked(prisma.session.findMany).mockResolvedValue([
      { sessionId: "session-1", deviceType: "Mobile" },
      { sessionId: "session-2", deviceType: "Desktop" },
    ] as never);

    const result = await AuthService.getSessions("user-1", "session-2");

    expect(prisma.session.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", expiresAt: { gt: expect.any(Date) } },
        select: expect.objectContaining({
          deviceType: true,
          browser: true,
          os: true,
          ipAddress: true,
          approxLocation: true,
          lastActiveAt: true,
        }),
      }),
    );
    expect(result.data).toEqual([
      { sessionId: "session-1", deviceType: "Mobile", isCurrent: false },
      { sessionId: "session-2", deviceType: "Desktop", isCurrent: true },
    ]);
  });
});

describe("AuthService passes session metadata on login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes parsed metadata to SessionRepo.createSession", async () => {
    vi.mocked(UserRepo.getUserByEmail).mockResolvedValue({
      userId: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hash",
      createdAt: new Date(),
    } as never);
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
    vi.mocked(generateTokens).mockReturnValue({
      accessToken: "access",
      refreshToken: "refresh",
    });
    const createSpy = vi
      .spyOn(SessionRepo, "createSession")
      .mockResolvedValue({} as never);

    await AuthService.login(
      "alice@example.com",
      "password123",
      "session-1",
      false,
      metadata,
    );

    expect(createSpy).toHaveBeenCalledWith(
      "session-1",
      "user-1",
      expect.any(String),
      expect.any(Date),
      false,
      expect.any(Date),
      metadata,
    );
  });
});
