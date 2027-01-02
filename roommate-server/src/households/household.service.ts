import { StatusCodes } from 'http-status-codes';
import { Household, Role } from '@generated/prisma/client';
import { nanoid } from 'nanoid';
import { ApiResponse } from '@common/utils/ApiResponse';
import { authorizeHouseholdMember } from '@common/utils/householdAuth';
import {
  checkJoinLockout,
  recordJoinFailure,
  resetJoinFailure,
} from '@common/middlewares/rateLimiter';
import { HouseholdDto } from '@src/common/dtos/HouseholdDto';
import UserDto from '@src/common/dtos/UserDto';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { HouseholdRepository } from '@src/households/household.repo';
import { KitchenTableService } from '@src/households/kitchenTable.service';
import { LedgerExportService } from '@src/households/ledgerExport.service';
import type {
  HouseholdUpdateData,
  KitchenTableBroadcastDto,
} from '@src/households/household.types';
import { UserRepo } from '@src/users/user.repo';

export class HouseholdService {
  static async create(userId: string, name: string, settings?: Record<string, unknown>) {
    const user: UserDto | null = await UserRepo.getUserById(userId);
    if (!user) return ApiResponse.error('User not found', StatusCodes.NOT_FOUND);

    const existing = await HouseholdRepository.findNamesLikeByUser(userId, name);
    const baseName = name?.trim() || '';
    let finalName = baseName;
    const existingNamesSet = new Set<string>(existing.map((r) => r.name));

    if (existingNamesSet.has(finalName)) {
      let suffix = 1;
      while (existingNamesSet.has(`${baseName} (${suffix})`)) {
        suffix++;
      }
      finalName = `${baseName} (${suffix})`;
    }

    const createdHouseholdRecord: Household =
      settings !== undefined
        ? await HouseholdRepository.create(finalName, userId, Role.ADMIN, settings)
        : await HouseholdRepository.create(finalName, userId, Role.ADMIN);

    if (!createdHouseholdRecord) {
      return ApiResponse.error('Unable to create Household', StatusCodes.CONFLICT);
    }

    return ApiResponse.success(
      { household: createdHouseholdRecord },
      'Household created',
      StatusCodes.CREATED
    );
  }

  static async update(userId: string, householdId: string, updateData: HouseholdUpdateData) {
    if (!householdId) {
      return ApiResponse.error('Household ID is required', StatusCodes.BAD_REQUEST);
    }

    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized) {
      return authz.error.status === StatusCodes.FORBIDDEN
        ? ApiResponse.error('You are not a member of this household', StatusCodes.FORBIDDEN)
        : authz.error;
    }

    if (authz.membership.role !== Role.ADMIN) {
      return ApiResponse.error(
        'Only space administrators can modify household settings',
        StatusCodes.FORBIDDEN
      );
    }

    const updated = await HouseholdRepository.update(householdId, updateData);
    if (!updated) {
      return ApiResponse.error('Failed to update household', StatusCodes.INTERNAL_SERVER_ERROR);
    }

    return ApiResponse.success(
      { household: updated },
      'Household settings updated successfully',
      StatusCodes.OK
    );
  }

  static async getHouseholdsByUser(userId: string) {
    const user: UserDto | null = await UserRepo.getUserById(userId);
    if (!user) return ApiResponse.error('User not found', StatusCodes.NOT_FOUND);

    const householdRecords = await HouseholdRepository.getHouseholdsByUser(userId);
    if (!householdRecords) {
      return ApiResponse.error(
        `Unable to fetch Households for the user: ${userId}`,
        StatusCodes.CONFLICT
      );
    }

    return ApiResponse.success(
      { household: householdRecords },
      `Households for the user: ${user.name}`
    );
  }

  static async delete(householdId: string, userId?: string) {
    if (!userId || !userId.trim()) {
      return ApiResponse.error('Unauthorized', StatusCodes.UNAUTHORIZED);
    }

    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized) return authz.error;

    if (authz.membership.role !== Role.ADMIN) {
      return ApiResponse.error(
        'Only space administrators can delete a household',
        StatusCodes.FORBIDDEN
      );
    }

    const household: HouseholdDto | null = await HouseholdRepository.getHouseholdById(householdId);
    if (!household) return ApiResponse.error('Household not found', StatusCodes.NOT_FOUND);

    const deleteHouseholdResponse = await HouseholdRepository.delete(householdId);
    if (!deleteHouseholdResponse) {
      return ApiResponse.error(
        `Unable to delete the Household: ${householdId}`,
        StatusCodes.CONFLICT
      );
    }

    return ApiResponse.success(
      { household: deleteHouseholdResponse },
      'Household deleted successfully'
    );
  }

  static async join(inviteCode: string, userId: string) {
    const lockout = await checkJoinLockout(userId);
    if (lockout.isLocked) {
      return ApiResponse.error(
        'Too many failed join attempts. Please try again in 30 minutes.',
        StatusCodes.TOO_MANY_REQUESTS,
        { retryAfterSeconds: lockout.remainingSeconds }
      );
    }

    const household: Household | null =
      await HouseholdRepository.getHouseholdByInviteCode(inviteCode);
    if (!household) {
      await recordJoinFailure(userId);
      return ApiResponse.error('Invalid or expired invite code', StatusCodes.BAD_REQUEST);
    }

    const settings = (household.settings as Record<string, unknown>) || {};
    if (typeof settings.inviteCodeExpiresAt === 'string') {
      const expiresAt = new Date(settings.inviteCodeExpiresAt).getTime();
      if (!isNaN(expiresAt) && Date.now() > expiresAt) {
        await recordJoinFailure(userId);
        return ApiResponse.error('Invalid or expired invite code', StatusCodes.BAD_REQUEST);
      }
    }

    const user: UserDto | null = await UserRepo.getUserById(userId);
    if (!user) return ApiResponse.error('User not found', StatusCodes.NOT_FOUND);

    const existingMembership = await HouseholdMemberRepo.isExistingUser(
      userId,
      household.householdId
    );
    if (existingMembership) {
      return ApiResponse.success(
        { household: { householdId: household.householdId, householdName: household.name } },
        'You are already a member of this household',
        StatusCodes.OK
      );
    }

    const joinedHousehold = await HouseholdMemberRepo.join(userId, household.householdId);
    if (!joinedHousehold) {
      return ApiResponse.error('Unable to join the Household', StatusCodes.CONFLICT);
    }

    await resetJoinFailure(userId);
    return ApiResponse.success(
      { household: { ...joinedHousehold, householdName: household.name } },
      'Joined the Household',
      StatusCodes.CREATED
    );
  }

  static async rotateInviteCode(householdId: string, userId: string) {
    const authz = await authorizeHouseholdMember(userId, householdId);
    if (!authz.authorized || authz.membership.role !== Role.ADMIN) {
      return ApiResponse.error(
        'Only household admins can rotate invite codes',
        StatusCodes.FORBIDDEN
      );
    }

    const newCode = nanoid(8);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const updated = await HouseholdRepository.rotateInviteCode(householdId, newCode, expiresAt);

    return ApiResponse.success(
      { inviteCode: updated.inviteCode, expiresAt: expiresAt.toISOString() },
      'Invite code rotated successfully',
      StatusCodes.OK
    );
  }

  // Delegations preserve full backwards compatibility while keeping SRP clean.
  static getKitchenTable(householdId: string, userId: string) {
    return KitchenTableService.get(householdId, userId);
  }

  static broadcastKitchenTable(householdId: string, userId: string, dto: KitchenTableBroadcastDto) {
    return KitchenTableService.broadcast(householdId, userId, dto);
  }

  static toggleKitchenTableRsvp(
    householdId: string,
    userId: string,
    attending: boolean,
    note?: string
  ) {
    return KitchenTableService.toggleRsvp(householdId, userId, attending, note);
  }

  static acknowledgeNotice(householdId: string, userId: string) {
    return KitchenTableService.acknowledgeNotice(householdId, userId);
  }

  static replyQna(householdId: string, userId: string, text: string) {
    return KitchenTableService.replyQna(householdId, userId, text);
  }

  static exportLedger(householdId: string, format = 'json') {
    return LedgerExportService.export(householdId, format);
  }
}
