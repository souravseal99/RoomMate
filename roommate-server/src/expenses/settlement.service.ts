import { StatusCodes } from 'http-status-codes';
import { SettlementRepo, SettlementDto } from '@src/expenses/settlement.repo';
import { ApiResponse } from '@src/common/utils/ApiResponse';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import { authorizeHouseholdMember } from '@src/common/utils/householdAuth';
import { ActivityService } from '@src/activities/activity.service';
import { ActivityType, NotificationType } from '@generated/prisma/client';
import { createModuleLogger } from '@common/utils/logger';
import { NotificationService } from '@src/notifications/notification.service';

const logger = createModuleLogger('settlements');

export class SettlementService {
  static async createSettlement(settlement: SettlementDto) {
    if (settlement.fromUserId === settlement.toUserId) {
      return ApiResponse.error('Cannot settle debts with yourself', StatusCodes.BAD_REQUEST);
    }

    if (
      typeof settlement.amount !== 'number' ||
      isNaN(settlement.amount) ||
      settlement.amount <= 0
    ) {
      return ApiResponse.error(
        'Settlement amount must be a number greater than 0',
        StatusCodes.BAD_REQUEST
      );
    }

    // Validate that both users are household members
    const fromIsMember = await HouseholdMemberRepo.isExistingUser(
      settlement.fromUserId,
      settlement.householdId
    );
    const toIsMember = await HouseholdMemberRepo.isExistingUser(
      settlement.toUserId,
      settlement.householdId
    );

    if (!fromIsMember || !toIsMember) {
      return ApiResponse.error(
        'Both users must be members of the household',
        StatusCodes.BAD_REQUEST
      );
    }

    try {
      const createdSettlement = await SettlementRepo.create(settlement);

      void ActivityService.logActivity({
        householdId: settlement.householdId,
        userId: settlement.fromUserId,
        type: ActivityType.SETTLEMENT,
        title: `settled $${settlement.amount.toFixed(2)} with flatmate`,
        description: 'Payment settled',
        metadata: {
          amount: settlement.amount,
          toUserId: settlement.toUserId,
          settlementId: createdSettlement.settlementId,
        },
      });

      void NotificationService.notifyUser(
        {
          userId: settlement.toUserId,
          householdId: settlement.householdId,
          actorId: settlement.fromUserId,
          type: NotificationType.SETTLEMENT_RECORDED,
          title: 'Settlement recorded',
          body: `A flatmate recorded a settlement of ${settlement.amount.toFixed(2)}.`,
          metadata: {
            settlementId: createdSettlement.settlementId,
            amount: settlement.amount,
            route: '/expenses',
          },
        },
        'settlementConfirmed'
      );

      return ApiResponse.success(
        createdSettlement,
        'Settlement recorded successfully',
        StatusCodes.CREATED
      );
    } catch (error) {
      logger.error({ err: error }, 'Error creating settlement');
      return ApiResponse.error('Unable to create settlement', StatusCodes.CONFLICT);
    }
  }

  static async getSettlementsByHousehold(householdId: string, userId: string) {
    const auth = await authorizeHouseholdMember(userId, householdId);
    if (!auth.authorized) return auth.error;

    try {
      const settlements = await SettlementRepo.getByHouseholdId(householdId);
      return ApiResponse.success(settlements);
    } catch (error) {
      logger.error({ err: error }, 'Error fetching settlements');
      return ApiResponse.error('Unable to fetch settlements', StatusCodes.INTERNAL_SERVER_ERROR);
    }
  }
}
