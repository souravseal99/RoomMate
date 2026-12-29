import { describe, it, expect, beforeEach, vi } from 'vitest';
import { hashRefreshToken } from '@src/auth/tokenCrypto';
import { AuthService } from '@src/auth/auth.service';
import { UserRepo } from '@src/users/user.repo';
import { SessionRepo } from '@src/auth/session.repo';
import bcrypt from 'bcrypt';
import { generateTokens, getNewAccessToken, validateRefreshToken } from '@common/utils/jwtHandler';
import { User } from '@generated/prisma/client';
import { StatusCodes } from 'http-status-codes';

vi.mock('@src/users/user.repo');
vi.mock('@src/auth/session.repo');
vi.mock('bcrypt');
vi.mock('@common/utils/jwtHandler');

vi.mock('@common/config', () => ({
  BCRYPT_SALT_ROUNDS: 10,
  JWT_REFRESH_EXPIRES_IN: '7d',
}));

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('refresh', () => {
    it('should successfully refresh and rotate token with valid cookie and matching session', async () => {
      const mockUser: User = {
        userId: 'user-123',
        name: 'Alice',
        email: 'alice@example.com',
        password: 'hashed_password',
        createdAt: new Date('2025-11-05'),
      };

      const futureDate = new Date(Date.now() + 100000);
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        refreshToken: 'valid_refresh_token',
        expiresAt: futureDate,
        createdAt: new Date(),
        user: mockUser,
      };

      vi.mocked(validateRefreshToken).mockResolvedValue({ userId: 'user-123' });
      vi.mocked(SessionRepo.getSession).mockResolvedValue(mockSession as any);
      vi.mocked(UserRepo.getUserById).mockResolvedValue(mockUser);
      vi.mocked(generateTokens).mockReturnValue({
        accessToken: 'rotated_access_token',
        refreshToken: 'rotated_refresh_token',
      });
      vi.mocked(SessionRepo.updateSession).mockResolvedValue({} as any);

      const result = await AuthService.refresh('valid_refresh_token', 'session-123');

      expect(validateRefreshToken).toHaveBeenCalledWith('valid_refresh_token');
      expect(SessionRepo.getSession).toHaveBeenCalledWith('session-123');
      expect(generateTokens).toHaveBeenCalledWith({ userId: 'user-123' });
      expect(SessionRepo.updateSession).toHaveBeenCalledWith(
        'session-123',
        hashRefreshToken('rotated_refresh_token'),
        expect.any(Date),
        'valid_refresh_token',
        expect.any(Date)
      );
      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: {
          userId: 'user-123',
          name: 'Alice',
          email: 'alice@example.com',
          accessToken: 'rotated_access_token',
          refreshToken: 'rotated_refresh_token',
        },
      });
    });

    it('should successfully refresh and return fresh access token during rotation grace period (RFC 6819)', async () => {
      const mockGraceUser: User = {
        userId: 'user-123',
        name: 'Alice',
        email: 'alice@example.com',
        password: 'hashed_password',
        createdAt: new Date('2025-11-05'),
      };
      const futureDate = new Date(Date.now() + 100000);
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        refreshToken: 'current_active_token',
        prevRefreshToken: 'recent_previous_token',
        rotatedAt: new Date(Date.now() - 5000), // rotated 5s ago (< 30s grace window)
        expiresAt: futureDate,
        createdAt: new Date(),
        user: mockGraceUser,
      };

      vi.mocked(validateRefreshToken).mockResolvedValue({ userId: 'user-123' });
      vi.mocked(SessionRepo.getSession).mockResolvedValue(mockSession as any);
      vi.mocked(UserRepo.getUserById).mockResolvedValue(mockGraceUser);
      vi.mocked(generateTokens).mockReturnValue({
        accessToken: 'grace_access_token',
        refreshToken: 'ignored_token',
      });

      const result = await AuthService.refresh('recent_previous_token', 'session-123');

      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: {
          userId: 'user-123',
          name: 'Alice',
          email: 'alice@example.com',
          accessToken: 'grace_access_token',
          rememberMe: false,
        },
      });
      expect(SessionRepo.updateSession).not.toHaveBeenCalled();
    });

    it('should reject refresh when previous refresh token is presented after grace period has expired', async () => {
      const futureDate = new Date(Date.now() + 100000);
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        refreshToken: 'current_active_token',
        prevRefreshToken: 'old_previous_token',
        rotatedAt: new Date(Date.now() - 40000), // rotated 40s ago (> 30s grace window)
        expiresAt: futureDate,
        createdAt: new Date(),
      };

      vi.mocked(validateRefreshToken).mockResolvedValue({ userId: 'user-123' });
      vi.mocked(SessionRepo.getSession).mockResolvedValue(mockSession as any);

      const result = await AuthService.refresh('old_previous_token', 'session-123');

      expect(SessionRepo.deleteSession).toHaveBeenCalledWith('session-123');
      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Session revoked due to invalid or reused token - please log in again',
      });
    });

    it('should reject refresh and return 401 when refresh token is invalid (VULN-07 fix)', async () => {
      vi.mocked(validateRefreshToken).mockResolvedValue(null as any);

      const result = await AuthService.refresh('invalid_token', 'session-123');

      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Refresh token invalid',
      });
      expect(SessionRepo.getSession).not.toHaveBeenCalled();
    });

    it('should reject refresh when session not found in database', async () => {
      vi.mocked(validateRefreshToken).mockResolvedValue({ userId: 'user-123' });
      vi.mocked(SessionRepo.getSession).mockResolvedValue(null);

      const result = await AuthService.refresh('valid_refresh_token', 'session-unknown');

      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Invalid session',
      });
    });

    it('should reject refresh and delete session when session is expired', async () => {
      const expiredSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        refreshToken: 'valid_refresh_token',
        expiresAt: new Date(Date.now() - 5000),
        createdAt: new Date(),
      };

      vi.mocked(validateRefreshToken).mockResolvedValue({ userId: 'user-123' });
      vi.mocked(SessionRepo.getSession).mockResolvedValue(expiredSession as any);
      vi.mocked(SessionRepo.deleteSession).mockResolvedValue({} as any);

      const result = await AuthService.refresh('valid_refresh_token', 'session-123');

      expect(SessionRepo.deleteSession).toHaveBeenCalledWith('session-123');
      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Session expired',
      });
    });

    it('should reject refresh when presented cookie token differs from database session (token theft prevention)', async () => {
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        refreshToken: 'token_stored_in_db',
        expiresAt: new Date(Date.now() + 100000),
        createdAt: new Date(),
      };

      vi.mocked(validateRefreshToken).mockResolvedValue({ userId: 'user-123' });
      vi.mocked(SessionRepo.getSession).mockResolvedValue(mockSession as any);

      const result = await AuthService.refresh('different_cookie_token', 'session-123');

      expect(SessionRepo.deleteSession).toHaveBeenCalledWith('session-123');
      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Session revoked due to invalid or reused token - please log in again',
      });
    });

    it('should reject refresh when userId in token does not match session userId', async () => {
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-attacker',
        refreshToken: 'valid_token',
        expiresAt: new Date(Date.now() + 100000),
        createdAt: new Date(),
      };

      vi.mocked(validateRefreshToken).mockResolvedValue({
        userId: 'user-victim',
      });
      vi.mocked(SessionRepo.getSession).mockResolvedValue(mockSession as any);

      const result = await AuthService.refresh('valid_token', 'session-123');

      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Session mismatch or invalid token - please log in again',
      });
    });

    it('should handle unexpected errors in refresh gracefully without reflecting error strings (VULN-08)', async () => {
      vi.mocked(validateRefreshToken).mockImplementation(() => {
        throw new Error('Internal crypto failure with sensitive driver trace');
      });

      const result = await AuthService.refresh('valid_token', 'session-123');

      expect(result).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: 'Unable to refresh token',
      });
      expect((result as any).message).not.toContain('Internal crypto failure');
    });
  });
});
