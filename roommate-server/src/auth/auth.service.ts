import bcrypt from "bcrypt";
import { StatusCodes } from "http-status-codes";
import prisma from "@common/utils/prisma";
import {
  generateTokens,
  getNewAccessToken,
  validateRefreshToken,
} from "@common/utils/jwtHandler";
import { User } from "@generated/prisma";
import { ApiResponse } from "@common/utils/ApiResponse";
import { BCRYPT_SALT_ROUNDS } from "@common/config";
import { RegisterUserResponse } from "@src/auth/types/RegisterUserResponse";
import { UserLoginResponse } from "@src/auth/types/UserLoginResponse";
import { UserRepo } from "@src/users/user.repo";
import { SessionRepo } from "./session.repo";

export class AuthService {
  private static prisma = prisma;

  static async registerUser(
    name: string,
    email: string,
    password: string,
    sessionId: string,
  ): Promise<RegisterUserResponse | ApiResponse> {
    try {
      const existingUser: User | null = await UserRepo.getUserByEmail(email);

      if (existingUser)
        return ApiResponse.error(
          "Email already registered",
          StatusCodes.CONFLICT,
        );

      const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

      const createdUser: User = await UserRepo.createUser(
        name,
        email,
        hashedPassword,
      );

      if (!createdUser)
        return ApiResponse.error("Unable to create user", StatusCodes.CONFLICT);

      const { accessToken, refreshToken } = generateTokens({
        userId: createdUser.userId,
      });

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      await SessionRepo.createSession(
        sessionId,
        createdUser.userId,
        refreshToken,
        expiresAt,
      );

      return ApiResponse.success(
        {
          userId: createdUser.userId,
          name: createdUser.name,
          email: createdUser.email,
          accessToken: accessToken,
          refreshToken: refreshToken,
        },
        "User successfully created",
      );
    } catch (error) {
      throw Error("User not created: auth.service.ts", { cause: error });
    }
  }

  static async login(
    email: string,
    password: string,
    sessionId: string,
    rememberMe = false,
  ): Promise<UserLoginResponse | ApiResponse> {
    try {
      // Dummy hash used for constant-time comparison when user is not found to prevent timing-based user enumeration (CWE-204)
      const DUMMY_HASH =
        "$2b$10$abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJK";
      const user: User | null = await UserRepo.getUserByEmail(email);

      const passwordHash = user ? user.password : DUMMY_HASH;
      const isPasswordMatched = await bcrypt.compare(password, passwordHash);

      if (!user || !isPasswordMatched) {
        return ApiResponse.error(
          "Invalid email or password",
          StatusCodes.UNAUTHORIZED,
        );
      }

      const { accessToken, refreshToken } = generateTokens({
        userId: user.userId,
      });

      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

      // Delete existing session if any, then create new one
      try {
        await SessionRepo.deleteSession(sessionId);
      } catch (_e) {
        // Ignore missing session
      }

      await SessionRepo.createSession(
        sessionId,
        user.userId,
        refreshToken,
        expiresAt,
        rememberMe,
      );

      return ApiResponse.success(
        {
          userId: user.userId,
          accessToken: accessToken,
          refreshToken: refreshToken,
          name: user.name,
          email: user.email,
        },
        `Welcome to Roommate ${user.name}`,
      );
    } catch (_error) {
      return ApiResponse.error("Unable to login");
    }
  }

  static async refresh(refreshToken: string, sessionId: string) {
    try {
      const decodedRefreshToken = await validateRefreshToken(refreshToken);

      if (!decodedRefreshToken) {
        return ApiResponse.error(
          "Refresh token invalid",
          StatusCodes.UNAUTHORIZED,
        );
      }

      const { userId } = decodedRefreshToken;

      if (!userId || userId === "") {
        return ApiResponse.error(
          "Unable to get the user id from the token",
          StatusCodes.UNAUTHORIZED,
        );
      }

      const session = await SessionRepo.getSession(sessionId);

      if (!session) {
        return ApiResponse.error("Invalid session", StatusCodes.UNAUTHORIZED);
      }

      if (new Date() > session.expiresAt) {
        try {
          await SessionRepo.deleteSession(sessionId);
        } catch (_e) {
          // Ignore
        }
        return ApiResponse.error("Session expired", StatusCodes.UNAUTHORIZED);
      }

      // Validate session belongs to the user
      if (session.userId !== userId) {
        return ApiResponse.error(
          "Session mismatch or invalid token - please log in again",
          StatusCodes.UNAUTHORIZED,
        );
      }

      // Check token rotation & grace period (RFC 6819 Section 5.2.2.3)
      const GRACE_PERIOD_MS = 30 * 1000; // 30 seconds
      let isGracePeriodMatch = false;

      if (session.refreshToken === refreshToken) {
        // Active refresh token matches
        isGracePeriodMatch = false;
      } else if (
        session.prevRefreshToken === refreshToken &&
        session.rotatedAt &&
        Date.now() - new Date(session.rotatedAt).getTime() <= GRACE_PERIOD_MS
      ) {
        // Valid concurrent request during rotation grace window
        isGracePeriodMatch = true;
      } else {
        return ApiResponse.error(
          "Session mismatch or invalid token - please log in again",
          StatusCodes.UNAUTHORIZED,
        );
      }

      const user = await UserRepo.getUserById(userId);
      if (!user) {
        return ApiResponse.error("User not found", StatusCodes.NOT_FOUND);
      }

      if (isGracePeriodMatch) {
        // Concurrent in-flight request during grace window: issue fresh access token
        const { accessToken: newAccessToken } = generateTokens({
          userId: user.userId,
        });

        return ApiResponse.success({
          userId: user.userId,
          name: user.name,
          email: user.email,
          accessToken: newAccessToken,
          refreshToken: session.refreshToken,
          rememberMe: session.rememberMe,
        });
      }

      // Normal rotation: Rotate tokens
      const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
        generateTokens({ userId: user.userId });

      const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      await SessionRepo.updateSession(
        sessionId,
        newRefreshToken,
        newExpiresAt,
        session.refreshToken,
        new Date(),
      );

      return ApiResponse.success({
        userId: user.userId,
        name: user.name,
        email: user.email,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        rememberMe: session.rememberMe,
      });
    } catch (error) {
      console.error("AuthService.refresh error:", error);
      return ApiResponse.error(
        "Unable to refresh token",
        StatusCodes.UNAUTHORIZED,
      );
    }
  }

  static async logout(sessionId?: string) {
    if (sessionId) {
      try {
        await SessionRepo.deleteSession(sessionId);
      } catch (_e) {
        // Session might not exist
      }
    }
    return ApiResponse.success(null, "Logged out successfully");
  }

  static async changePassword(
    userId: string,
    currentPassword?: string,
    newPassword?: string,
  ) {
    if (!currentPassword || !newPassword) {
      return ApiResponse.error(
        "Both current password and new password are required",
        StatusCodes.BAD_REQUEST,
      );
    }

    if (newPassword.length < 8) {
      return ApiResponse.error(
        "New password must be at least 8 characters long",
        StatusCodes.BAD_REQUEST,
      );
    }

    const user = await UserRepo.getUserById(userId);
    if (!user) {
      return ApiResponse.error("User not found", StatusCodes.NOT_FOUND);
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return ApiResponse.error(
        "Current password does not match",
        StatusCodes.UNAUTHORIZED,
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await UserRepo.updateUser(userId, { password: hashedPassword });

    return ApiResponse.success(null, "Password changed successfully");
  }

  static async getSessions(userId: string) {
    const sessions = await SessionRepo.getUserSessions(userId);
    return ApiResponse.success(sessions, "Active sessions retrieved");
  }

  static async revokeSession(userId: string, sessionId: string) {
    const session = await SessionRepo.getSession(sessionId);
    if (!session || session.userId !== userId) {
      return ApiResponse.error("Session not found", StatusCodes.NOT_FOUND);
    }

    await SessionRepo.deleteSession(sessionId);
    return ApiResponse.success(null, "Session revoked");
  }

  static async revokeOtherSessions(userId: string, currentSessionId?: string) {
    await SessionRepo.deleteOtherSessions(userId, currentSessionId);
    return ApiResponse.success(null, "All other sessions revoked");
  }
}
