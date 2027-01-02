import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Role, Household } from '@generated/prisma/client';
import { StatusCodes } from 'http-status-codes';

// Mock Prisma FIRST to prevent PrismaClient instantiation errors
vi.mock('@src/common/utils/prisma', () => ({
  default: {},
}));

vi.mock('@src/users/user.repo');
vi.mock('@src/households/household.repo');
vi.mock('@src/household-members/householdMember.repo');

import { HouseholdService } from '@src/households/household.service';
import { HouseholdRepository } from '@src/households/household.repo';
import { UserRepo } from '@src/users/user.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';

describe('HouseholdService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('join', () => {
    it('should successfully join household with invite code', async () => {
      const mockHousehold: Household = {
        householdId: 'household-123',
        name: 'Shared House',
        inviteCode: 'INVITE12',
        createdAt: new Date('2025-11-05'),
      };

      const mockUser = {
        userId: 'user-456',
        name: 'Bob',
        email: 'bob@example.com',
        password: 'hashed_password',
        createdAt: new Date('2025-11-01'),
      };

      const mockJoinedMember = {
        householdMemberId: 'member-789',
        userId: 'user-456',
        householdId: 'household-123',
        role: Role.MEMBER,
      };

      vi.mocked(HouseholdRepository.getHouseholdByInviteCode).mockResolvedValue(mockHousehold);
      vi.mocked(UserRepo.getUserById).mockResolvedValue(mockUser);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);
      vi.mocked(HouseholdMemberRepo.join).mockResolvedValue(mockJoinedMember);

      const result = await HouseholdService.join('INVITE12', 'user-456');

      expect(HouseholdRepository.getHouseholdByInviteCode).toHaveBeenCalledWith('INVITE12');
      expect(UserRepo.getUserById).toHaveBeenCalledWith('user-456');
      expect(HouseholdMemberRepo.isExistingUser).toHaveBeenCalledWith('user-456', 'household-123');
      expect(HouseholdMemberRepo.join).toHaveBeenCalledWith('user-456', 'household-123');
      expect(result).toMatchObject({
        status: StatusCodes.CREATED,
        message: 'Joined the Household',
        data: {
          household: {
            ...mockJoinedMember,
            householdName: 'Shared House',
          },
        },
      });
    });

    it('should return idempotent success when user already member of household', async () => {
      const mockHousehold: Household = {
        householdId: 'household-123',
        name: 'Shared House',
        inviteCode: 'INVITE12',
        createdAt: new Date('2025-11-05'),
      };

      const mockUser = {
        userId: 'user-456',
        name: 'Bob',
        email: 'bob@example.com',
        password: 'hashed_password',
        createdAt: new Date('2025-11-01'),
      };

      const existingMember = {
        householdMemberId: 'member-existing',
        userId: 'user-456',
        householdId: 'household-123',
        role: Role.MEMBER,
      };

      vi.mocked(HouseholdRepository.getHouseholdByInviteCode).mockResolvedValue(mockHousehold);
      vi.mocked(UserRepo.getUserById).mockResolvedValue(mockUser);
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(existingMember as any);

      const result = await HouseholdService.join('INVITE12', 'user-456');

      expect(HouseholdMemberRepo.isExistingUser).toHaveBeenCalledWith('user-456', 'household-123');
      expect(HouseholdMemberRepo.join).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.OK,
        message: 'You are already a member of this household',
        data: {
          household: {
            householdId: 'household-123',
            householdName: 'Shared House',
          },
        },
      });
    });

    it('should reject with uniform message when household not found by invite code', async () => {
      vi.mocked(HouseholdRepository.getHouseholdByInviteCode).mockResolvedValue(null);

      const result = await HouseholdService.join('INVALID_CODE', 'user-456');

      expect(HouseholdRepository.getHouseholdByInviteCode).toHaveBeenCalledWith('INVALID_CODE');
      expect(UserRepo.getUserById).not.toHaveBeenCalled();
      expect(HouseholdMemberRepo.join).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: 'Invalid or expired invite code',
      });
    });

    it('should reject with uniform message when invite code has expired', async () => {
      const expiredHousehold: any = {
        householdId: 'household-expired',
        name: 'Expired Space',
        inviteCode: 'EXPIRED1',
        createdAt: new Date('2025-11-01'),
        settings: {
          inviteCodeExpiresAt: new Date(Date.now() - 100000).toISOString(),
        },
      };

      vi.mocked(HouseholdRepository.getHouseholdByInviteCode).mockResolvedValue(expiredHousehold);

      const result = await HouseholdService.join('EXPIRED1', 'user-456');

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: 'Invalid or expired invite code',
      });
      expect(HouseholdMemberRepo.join).not.toHaveBeenCalled();
    });
  });

  describe('rotateInviteCode', () => {
    it('should allow household admin to rotate invite code', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-1',
        userId: 'admin-1',
        householdId: 'h-1',
        role: Role.ADMIN,
      } as any);

      vi.mocked(HouseholdRepository.rotateInviteCode).mockResolvedValue({
        householdId: 'h-1',
        inviteCode: 'NEWCODE1',
        name: 'House',
      } as any);

      const result = await HouseholdService.rotateInviteCode('h-1', 'admin-1');

      expect(result.status).toBe(StatusCodes.OK);
      expect(result.message).toBe('Invite code rotated successfully');
      expect(result.data).toHaveProperty('inviteCode');
      expect(result.data).toHaveProperty('expiresAt');
    });

    it('should reject non-admin from rotating invite code', async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: 'hm-2',
        userId: 'member-1',
        householdId: 'h-1',
        role: Role.MEMBER,
      } as any);

      const result = await HouseholdService.rotateInviteCode('h-1', 'member-1');

      expect(result.status).toBe(StatusCodes.FORBIDDEN);
      expect(result.message).toBe('Only household admins can rotate invite codes');
    });
  });
});
