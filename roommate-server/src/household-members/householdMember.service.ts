import { ApiResponse } from "@common/utils/ApiResponse";
import { ActivityType, Role } from "@generated/prisma";
import { HouseholdMemberDto } from "@common/dtos/HouseholdMemberDto";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import { HouseholdRepository } from "@src/households/household.repo";
import { StatusCodes } from "http-status-codes";
import { ChoreRepo } from "@src/chore/chore.repo";
import {
  ChoreAssignment,
  distributeChores,
} from "@src/chore/choreDistribution";
import { ActivityService } from "@src/activities/activity.service";
import { householdEventHub } from "@src/events/householdEventHub";
import { ExpenseService } from "@src/expenses/expense.service";
import { BalanceMember } from "@src/expenses/memberBalances";

export class HouseholdMemberService {
  static async create(userId: string, householdId?: string, role?: Role) {
    const householdMemberBody: HouseholdMemberDto = {
      userId: userId,
      householdId: householdId,
      role: role || Role.MEMBER,
    };

    const createdHouseholdMember: HouseholdMemberDto =
      await HouseholdMemberRepo.create(householdMemberBody);

    if (!createdHouseholdMember)
      return ApiResponse.error(
        "Unable to create household member",
        StatusCodes.CONFLICT,
      );

    return ApiResponse.success(
      {
        householdMember: createdHouseholdMember,
      },
      "Successfully created household member",
    );
  }

  static async getHouseholdMembersByHouseholdId(
    householdId: string,
    requesterUserId?: string,
  ) {
    if (requesterUserId) {
      const membership = await HouseholdMemberRepo.isExistingUser(
        requesterUserId,
        householdId,
      );

      if (!membership) {
        return ApiResponse.error(
          "You do not belong to this household",
          StatusCodes.FORBIDDEN,
        );
      }
    }

    const household = await HouseholdRepository.getHouseholdById(householdId);

    if (!household) {
      return ApiResponse.error("Household not found", StatusCodes.NOT_FOUND);
    }

    const householdMembers =
      await HouseholdMemberRepo.getByHouseholdId(householdId);

    if (!householdMembers) {
      return ApiResponse.error(
        "No members found for this household",
        StatusCodes.NOT_FOUND,
      );
    }

    return ApiResponse.success(
      householdMembers,
      "Successfully fetched household members",
    );
  }

  static async getSuggestedMembers(userId: string) {
    const suggestedMembers =
      await HouseholdMemberRepo.getSuggestedCoMembers(userId);

    return ApiResponse.success(
      { suggestedMembers },
      "Successfully fetched suggested roommates",
      StatusCodes.OK,
    );
  }

  static async leave(userId: string, householdId: string) {
    // Check if user is a member
    const membership = await HouseholdMemberRepo.isExistingUser(
      userId,
      householdId,
    );

    if (!membership) {
      return ApiResponse.error(
        "Not a member of this household",
        StatusCodes.NOT_FOUND,
      );
    }

    const members = await HouseholdMemberRepo.getByHouseholdId(householdId);
    const remainingMembers = members.filter((m) => m.userId !== userId);

    if (remainingMembers.length === 0) {
      await HouseholdRepository.delete(householdId);
      return ApiResponse.success(
        null,
        "Left household successfully. Household deleted as you were the sole member.",
      );
    }

    const blockedReason = await this.getUnsettledReason(
      userId,
      householdId,
      members,
    );
    if (blockedReason) {
      return ApiResponse.error(blockedReason, StatusCodes.CONFLICT);
    }

    const pendingChores = await ChoreRepo.getPendingByHousehold(householdId);

    const choreAssignments = distributeChores(
      userId,
      remainingMembers.map((m) => m.userId),
      pendingChores,
    );

    const removedMember = await HouseholdMemberRepo.leave(userId, householdId, {
      newAdminId:
        membership.role === Role.ADMIN ? remainingMembers[0].userId : undefined,
      choreAssignments,
    });

    if (!removedMember) {
      return ApiResponse.error(
        "Household members changed while you were leaving. Please try again.",
        StatusCodes.CONFLICT,
      );
    }

    if (choreAssignments.length > 0) {
      await this.announceChoreHandover(
        userId,
        householdId,
        choreAssignments,
        new Map(members.map((m) => [m.userId, m.user.name])),
        new Map(pendingChores.map((c) => [c.choreId, c.description])),
      );
    }

    return ApiResponse.success(null, "Left household successfully");
  }

  /** Tells the remaining members which chores they have taken over. */
  private static async announceChoreHandover(
    userId: string,
    householdId: string,
    choreAssignments: ChoreAssignment[],
    memberNames: Map<string, string>,
    choreDescriptions: Map<string, string>,
  ) {
    const count = choreAssignments.length;

    await ActivityService.logActivity({
      householdId,
      userId,
      type: ActivityType.CHORE_REASSIGNED,
      title: `left and handed over ${count} ${count === 1 ? "chore" : "chores"}`,
      description: choreAssignments
        .map(
          ({ choreId, assignedToId }) =>
            `${choreDescriptions.get(choreId)} → ${memberNames.get(assignedToId)}`,
        )
        .join(", "),
      metadata: {
        assignments: choreAssignments.map(({ choreId, assignedToId }) => ({
          choreId,
          assignedToId,
        })),
      },
    });

    householdEventHub.publish({
      householdId,
      action: "CHORE_UPDATED",
      payload: { actorId: userId, count },
    });
  }

  /**
   * Explains why unsettled money blocks a member from leaving, or returns null.
   *
   * Checks outstanding payments rather than a non-zero balance, because rounding
   * can leave a few cents on a balance that nobody is able to settle.
   */
  private static async getUnsettledReason(
    userId: string,
    householdId: string,
    members: BalanceMember[],
  ): Promise<string | null> {
    const outstanding = await ExpenseService.getOutstandingSettlements(
      householdId,
      members,
    );
    const total = (key: "fromUserId" | "toUserId") =>
      outstanding
        .filter((s) => s[key] === userId)
        .reduce((sum, s) => sum + s.amount, 0);

    const owes = total("fromUserId");
    if (owes > 0) {
      return `Cannot leave household: you have an unsettled debt of $${owes.toFixed(2)}. Please settle up with your flatmates before departing.`;
    }

    const owed = total("toUserId");
    if (owed > 0) {
      return `Cannot leave household: your flatmates still owe you $${owed.toFixed(2)}. Please settle up with them before departing.`;
    }

    return null;
  }
}
