import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { StatusCodes } from 'http-status-codes';
import { generateTokens, validateRefreshToken } from '@common/utils/jwtHandler';
import { User } from '@generated/prisma/client';
import { ApiResponse } from '@common/utils/ApiResponse';
import { BCRYPT_SALT_ROUNDS } from '@common/config';
import { RegisterUserResponse } from '@src/auth/types/RegisterUserResponse';
import { UserLoginResponse } from '@src/auth/types/UserLoginResponse';
import { UserRepo } from '@src/users/user.repo';
import { SessionRepo } from './session.repo';
import {
  ROTATION_GRACE_PERIOD_MS,
  computeInitialSessionBounds,
  computeRenewedExpiry,
  getSessionPolicy,
} from './sessionPolicy';
import { hashRefreshToken, hashesMatch } from './tokenCrypto';
import { createModuleLogger } from '@common/utils/logger';

const logger = createModuleLogger('auth');

// Precomputed once at module load with the active bcrypt cost factor to keep
// non-existent account logins constant-time (CWE-204).
const DUMMY_BCRYPT_HASH = bcrypt.hashSync(
  crypto.randomBytes(32).toString('hex'),
  BCRYPT_SALT_ROUNDS
);

export class AuthService {
  static async registerUser(
    name: string,
    email: string,
    password: string,
    sessionId: string
  ): Promise<RegisterUserResponse | ApiResponse> {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const existingUser: User | null = await UserRepo.getUserByEmail(normalizedEmail);

      if (existingUser) return ApiResponse.error('Email already registered', StatusCodes.CONFLICT);

      const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

      const createdUser: User = await UserRepo.createUser(name, normalizedEmail, hashedPassword);

      if (!createdUser) return ApiResponse.error('Unable to create user', StatusCodes.CONFLICT);

      const { accessToken, refreshToken } = generateTokens({
        userId: createdUser.userId,
      });

      const policy = getSessionPolicy(false);
      const { expiresAt, maxExpiresAt } = computeInitialSessionBounds(policy, new Date());
      await SessionRepo.createSession(
        sessionId,
        createdUser.userId,
        hashRefreshToken(refreshToken),
        expiresAt,
        policy.rememberMe,
        maxExpiresAt
      );

      return ApiResponse.success(
        {
          userId: createdUser.userId,
          name: createdUser.name,
          email: createdUser.email,
          accessToken: accessToken,
          refreshToken: refreshToken,
          rememberMe: policy.rememberMe,
        },
        'User successfully created'
      );
    } catch (error) {
      throw Error('User not created: auth.service.ts', { cause: error });
    }
  }

  static async login(
    email: string,
    password: string,
    sessionId: string,
    rememberMe = false
  ): Promise<UserLoginResponse | ApiResponse> {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const user: User | null = await UserRepo.getUserByEmail(normalizedEmail);

      // Run constant-time bcrypt compare even for missing users or OAuth-only accounts (password: null)
      const passwordHash = user?.password ?? DUMMY_BCRYPT_HASH;
      const isPasswordMatched = await bcrypt.compare(password, passwordHash);

      if (!user || !user.password || !isPasswordMatched) {
        return ApiResponse.error('Invalid email or password', StatusCodes.UNAUTHORIZED);
      }

      const { accessToken, refreshToken } = generateTokens({
        userId: user.userId,
      });

      const policy = getSessionPolicy(rememberMe);
      const { expiresAt, maxExpiresAt } = computeInitialSessionBounds(policy, new Date());

      // Atomically replace existing session for this tab/device (single DB round-trip).
      await SessionRepo.upsertSession(
        sessionId,
        user.userId,
        hashRefreshToken(refreshToken),
        expiresAt,
        policy.rememberMe,
        maxExpiresAt
      );

      return ApiResponse.success(
        {
          userId: user.userId,
          accessToken: accessToken,
          refreshToken: refreshToken,
          name: user.name,
          email: user.email,
          rememberMe: policy.rememberMe,
        },
        `Welcome to Roommate ${user.name}`
      );
    } catch (error) {
      logger.error({ err: error }, 'AuthService.login error');
      return ApiResponse.error('Unable to login');
    }
  }

  static async refresh(refreshToken: string, sessionId: string) {
    try {
      const decodedRefreshToken = await validateRefreshToken(refreshToken);

      if (!decodedRefreshToken) {
        return ApiResponse.error('Refresh token invalid', StatusCodes.UNAUTHORIZED);
      }

      const { userId } = decodedRefreshToken;

      if (!userId || userId === '') {
        return ApiResponse.error(
          'Unable to get the user id from the token',
          StatusCodes.UNAUTHORIZED
        );
      }

      const session = await SessionRepo.getSession(sessionId);

      if (!session) {
        return ApiResponse.error('Invalid session', StatusCodes.UNAUTHORIZED);
      }

      const now = new Date();
      const maxExpiresAt = session.maxExpiresAt ?? session.expiresAt;
      if (now > session.expiresAt || now > maxExpiresAt) {
        try {
          await SessionRepo.deleteSession(sessionId);
        } catch (_e) {
          // Ignore
        }
        return ApiResponse.error('Session expired', StatusCodes.UNAUTHORIZED);
      }

      // Validate session belongs to the user
      if (session.userId !== userId) {
        try {
          await SessionRepo.deleteSession(sessionId);
        } catch (_e) {
          // Ignore
        }
        return ApiResponse.error(
          'Session mismatch or invalid token - please log in again',
          StatusCodes.UNAUTHORIZED
        );
      }

      // Check token rotation & grace period (RFC 6819 Section 5.2.2.3)
      const incomingTokenHash = hashRefreshToken(refreshToken);
      const isCurrentTokenMatch =
        hashesMatch(session.refreshToken, incomingTokenHash) ||
        hashesMatch(session.refreshToken, refreshToken);
      const isGracePeriodMatch =
        !isCurrentTokenMatch &&
        Boolean(session.prevRefreshToken && session.rotatedAt) &&
        (hashesMatch(session.prevRefreshToken!, incomingTokenHash) ||
          hashesMatch(session.prevRefreshToken!, refreshToken)) &&
        now.getTime() - new Date(session.rotatedAt!).getTime() <= ROTATION_GRACE_PERIOD_MS;

      if (!isCurrentTokenMatch && !isGracePeriodMatch) {
        // Potential refresh token reuse attack: revoke session immediately
        try {
          await SessionRepo.deleteSession(sessionId);
        } catch (_e) {
          // Ignore
        }
        return ApiResponse.error(
          'Session revoked due to invalid or reused token - please log in again',
          StatusCodes.UNAUTHORIZED
        );
      }

      const user = session.user ?? (await UserRepo.getUserById(userId));
      if (!user) {
        return ApiResponse.error('User not found', StatusCodes.NOT_FOUND);
      }

      const sessionRememberMe = session.rememberMe === true;
      const policy = getSessionPolicy(sessionRememberMe);

      if (isGracePeriodMatch) {
        // Concurrent in-flight request during grace window: issue fresh access token only
        const { accessToken: newAccessToken } = generateTokens({
          userId: user.userId,
        });

        return ApiResponse.success({
          userId: user.userId,
          name: user.name,
          email: user.email,
          accessToken: newAccessToken,
          rememberMe: sessionRememberMe,
        });
      }

      // Normal rotation: Rotate tokens & preserve session persistence policy capped at maxExpiresAt
      const { accessToken: newAccessToken, refreshToken: newRefreshToken } = generateTokens({
        userId: user.userId,
      });

      const newExpiresAt = computeRenewedExpiry(policy, now, maxExpiresAt);
      await SessionRepo.updateSession(
        sessionId,
        hashRefreshToken(newRefreshToken),
        newExpiresAt,
        session.refreshToken,
        now
      );

      return ApiResponse.success({
        userId: user.userId,
        name: user.name,
        email: user.email,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        rememberMe: sessionRememberMe,
      });
    } catch (error) {
      logger.error({ err: error }, 'AuthService.refresh error');
      return ApiResponse.error('Unable to refresh token', StatusCodes.UNAUTHORIZED);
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
    return ApiResponse.success(null, 'Logged out successfully');
  }

  static async changePassword(
    userId: string,
    currentPassword?: string,
    newPassword?: string,
    currentSessionId?: string
  ) {
    if (!currentPassword || !newPassword) {
      return ApiResponse.error(
        'Both current password and new password are required',
        StatusCodes.BAD_REQUEST
      );
    }

    if (newPassword.length < 8) {
      return ApiResponse.error(
        'New password must be at least 8 characters long',
        StatusCodes.BAD_REQUEST
      );
    }

    const user = await UserRepo.getUserById(userId);
    if (!user) {
      return ApiResponse.error('User not found', StatusCodes.NOT_FOUND);
    }

    if (!user.password) {
      return ApiResponse.error(
        'Password login is not configured for this account',
        StatusCodes.BAD_REQUEST
      );
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return ApiResponse.error('Current password does not match', StatusCodes.UNAUTHORIZED);
    }

    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await UserRepo.updateUser(userId, { password: hashedPassword });
    await SessionRepo.deleteOtherSessions(userId, currentSessionId);

    return ApiResponse.success(null, 'Password changed successfully');
  }

  static async getSessions(userId: string) {
    const sessions = await SessionRepo.getUserSessions(userId);
    return ApiResponse.success(sessions, 'Active sessions retrieved');
  }

  static async revokeSession(userId: string, sessionId: string) {
    const session = await SessionRepo.getSession(sessionId);
    if (!session || session.userId !== userId) {
      return ApiResponse.error('Session not found', StatusCodes.NOT_FOUND);
    }

    await SessionRepo.deleteSession(sessionId);
    return ApiResponse.success(null, 'Session revoked');
  }

  static async revokeOtherSessions(userId: string, currentSessionId?: string) {
    await SessionRepo.deleteOtherSessions(userId, currentSessionId);
    return ApiResponse.success(null, 'All other sessions revoked');
  }
}
