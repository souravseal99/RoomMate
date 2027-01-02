import prisma from "@common/utils/prisma";
import type { SessionMetadata } from "./deviceInfo";

export class SessionRepo {
  static async createSession(
    sessionId: string,
    userId: string,
    refreshToken: string,
    expiresAt: Date,
    rememberMe = false,
    maxExpiresAt: Date = expiresAt,
    metadata?: SessionMetadata,
  ) {
    return await prisma.session.create({
      data: {
        sessionId,
        userId,
        refreshToken,
        expiresAt,
        rememberMe,
        maxExpiresAt,
        ...(metadata
          ? {
              deviceType: metadata.deviceType,
              browser: metadata.browser,
              os: metadata.os,
              ipAddress: metadata.ipAddress,
              approxLocation: metadata.approxLocation,
              lastActiveAt: metadata.lastActiveAt,
            }
          : {}),
      },
    });
  }

  static async getSession(sessionId: string) {
    return await prisma.session.findUnique({
      where: { sessionId },
      include: { user: true },
    });
  }

  static async updateSession(
    sessionId: string,
    refreshToken: string,
    expiresAt: Date,
    prevRefreshToken?: string,
    rotatedAt?: Date,
    touchLastActiveAt?: boolean,
  ) {
    return await prisma.session.update({
      where: { sessionId },
      data: {
        refreshToken,
        expiresAt,
        ...(prevRefreshToken !== undefined && { prevRefreshToken }),
        ...(rotatedAt !== undefined && { rotatedAt }),
        ...(touchLastActiveAt && { lastActiveAt: new Date() }),
      },
    });
  }

  static async deleteSession(sessionId: string) {
    return await prisma.session.delete({
      where: { sessionId },
    });
  }

  static async deleteUserSessions(userId: string) {
    return await prisma.session.deleteMany({
      where: { userId },
    });
  }

  static async getUserSessions(userId: string) {
    return await prisma.session.findMany({
      where: { userId, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: {
        sessionId: true,
        userId: true,
        deviceType: true,
        browser: true,
        os: true,
        ipAddress: true,
        approxLocation: true,
        lastActiveAt: true,
        createdAt: true,
        expiresAt: true,
        rotatedAt: true,
      },
    });
  }

  static async deleteOtherSessions(userId: string, currentSessionId?: string) {
    return await prisma.session.deleteMany({
      where: {
        userId,
        ...(currentSessionId ? { sessionId: { not: currentSessionId } } : {}),
      },
    });
  }
}
