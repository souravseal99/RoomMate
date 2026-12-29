import { StatusCodes } from 'http-status-codes';
import { ActivityType, NotificationType, Role } from '@generated/prisma/client';
import { ApiResponse } from '@src/common/utils/ApiResponse';
import { authorizeHouseholdMember } from '@src/common/utils/householdAuth';
import { ChoreRepo } from '@src/chore/chore.repo';
import { HouseholdMemberRepo } from '@src/household-members/householdMember.repo';
import ChoreDto from '@src/common/dtos/ChoreDto';
import UpdateChoreType from '@src/chore/types/UpdateChoreType';
import { calculateChoreKarma } from '@src/chore/utils';
import { computeCompletionTransition } from '@src/chore/rolloverPolicy';
import { computePunchcardMetrics } from '@src/chore/punchcardMetrics';
import { ActivityService } from '@src/activities/activity.service';
import { householdEventHub } from '@src/events/householdEventHub';
import { NotificationService } from '@src/notifications/notification.service';
import { buildChoreNudgeKey } from '@src/notifications/notification.types';

function canManageChore(assignedToId: string | null, userId: string, role: Role) {
  return role === Role.ADMIN || assignedToId === userId;
}

export class ChoreService {
  static async add(addChoreRequest: ChoreDto, userId: string) {
    const auth = await authorizeHouseholdMember(userId, addChoreRequest.householdId);
    if (!auth.authorized) return auth.error;

    if (addChoreRequest.assignedToId) {
      const isMember = await HouseholdMemberRepo.isExistingUser(
        addChoreRequest.assignedToId,
        addChoreRequest.householdId
      );
      if (!isMember) {
        return ApiResponse.error(
          'Assigned user does not belong to this household',
          StatusCodes.BAD_REQUEST
        );
      }
    }

    const choreToCreate = addChoreRequest.nextDue
      ? addChoreRequest
      : { ...addChoreRequest, nextDue: new Date() };

    const createdChore = await ChoreRepo.create(choreToCreate);

    if (createdChore.assignedToId && createdChore.assignedToId !== userId) {
      void NotificationService.notifyUser(
        {
          userId: createdChore.assignedToId,
          householdId: createdChore.householdId,
          actorId: userId,
          type: NotificationType.CHORE_ASSIGNED,
          title: 'New duty assigned',
          body: `You were assigned "${createdChore.description}".`,
          metadata: { choreId: createdChore.choreId, route: '/chores' },
        },
        'choreAssigned'
      );
    }

    return ApiResponse.success(createdChore, 'Chore Created', StatusCodes.CREATED);
  }

  static async completeChore(updateChoreRequest: UpdateChoreType, userId: string) {
    const chore = await ChoreRepo.getChoreWithUser(updateChoreRequest.choreId || '');
    if (!chore) return ApiResponse.error('Chore not found', StatusCodes.NOT_FOUND);

    const auth = await authorizeHouseholdMember(userId, chore.householdId);
    if (!auth.authorized) return auth.error;

    if (!canManageChore(chore.assignedToId, userId, auth.membership.role)) {
      return ApiResponse.error(
        'Only the chore owner or a household admin can update this duty',
        StatusCodes.FORBIDDEN
      );
    }

    if (updateChoreRequest.assignedToId !== undefined && updateChoreRequest.assignedToId !== null) {
      const assigneeMembership = await HouseholdMemberRepo.isExistingUser(
        updateChoreRequest.assignedToId,
        chore.householdId
      );
      if (!assigneeMembership) {
        return ApiResponse.error(
          'Assigned user does not belong to this household',
          StatusCodes.BAD_REQUEST
        );
      }
    }

    if (updateChoreRequest.nextDue) {
      updateChoreRequest.nextDue = new Date(updateChoreRequest.nextDue);
    }

    const now = new Date();
    const effectiveFrequency = updateChoreRequest.frequency ?? chore.frequency;
    const isCompleting = updateChoreRequest.completed === true;
    const isReopening = updateChoreRequest.completed === false;
    const isAlreadyCompletedOnce =
      isCompleting && chore.completed && (effectiveFrequency || '').toUpperCase() === 'ONCE';

    // Idempotency: repeat completion of an already-completed ONCE chore skips duplicate logs/dissolves.
    const transition =
      (isCompleting && !isAlreadyCompletedOnce) || isReopening
        ? computeCompletionTransition(
            { frequency: effectiveFrequency, nextDue: chore.nextDue },
            isCompleting,
            now
          )
        : null;

    const payloadToPersist: UpdateChoreType = transition
      ? {
          ...updateChoreRequest,
          completed: transition.completed,
          completedAt: transition.completedAt,
          ...(transition.kind === 'rollover'
            ? { nextDue: updateChoreRequest.nextDue ?? transition.nextDue }
            : {}),
        }
      : updateChoreRequest;

    const updatedChore = await ChoreRepo.update(payloadToPersist);
    const karmaEarned = calculateChoreKarma(updatedChore.priority, updatedChore.frequency);
    const targetHouseholdId = updatedChore.householdId || chore.householdId;
    const targetDescription = updatedChore.description || chore.description;
    const assignedUserId = updatedChore.assignedToId || chore.assignedToId;

    if (transition?.kind === 'rollover' && (assignedUserId || userId)) {
      void NotificationService.dissolveChoreNotifications(targetHouseholdId, updatedChore.choreId);
      void ActivityService.logActivity({
        householdId: targetHouseholdId,
        userId: assignedUserId || userId,
        type: ActivityType.CHORE_COMPLETED,
        title: `stamped ${targetDescription}`,
        description: `+${karmaEarned} House Karma awarded · Next cycle scheduled`,
        metadata: {
          karma: karmaEarned,
          choreId: updatedChore.choreId,
          choreDescription: targetDescription,
          cycleDueDate: transition.previousDue.toISOString(),
          nextDue: updatedChore.nextDue.toISOString(),
          rolledOver: true,
        },
      });
    } else if (transition?.kind === 'complete-once' && assignedUserId) {
      void NotificationService.dissolveChoreNotifications(targetHouseholdId, updatedChore.choreId);
      await ActivityService.removeChoreActivity(
        targetHouseholdId,
        updatedChore.choreId,
        targetDescription
      );
      void ActivityService.logActivity({
        householdId: targetHouseholdId,
        userId: assignedUserId,
        type: ActivityType.CHORE_COMPLETED,
        title: `stamped ${targetDescription}`,
        description: `+${karmaEarned} House Karma awarded`,
        metadata: {
          karma: karmaEarned,
          choreId: updatedChore.choreId,
          choreDescription: targetDescription,
          rolledOver: false,
        },
      });
    } else if (transition?.kind === 'reopen') {
      await ActivityService.removeChoreActivity(
        targetHouseholdId,
        updatedChore.choreId,
        targetDescription
      );
    }

    householdEventHub.publish({
      householdId: targetHouseholdId,
      action: updateChoreRequest.completed ? 'CHORE_COMPLETED' : 'CHORE_UPDATED',
      payload: {
        actorId: userId,
        choreId: updatedChore.choreId,
        description: targetDescription,
      },
    });

    return ApiResponse.success(
      {
        ...updatedChore,
        karmaEarned,
        rolledOver: transition?.rolledOver ?? false,
        ...(transition?.kind === 'rollover'
          ? { previousDueDate: transition.previousDue.toISOString() }
          : {}),
      },
      transition?.kind === 'rollover'
        ? 'Chore completed and rolled over to next cycle'
        : 'Chore Updated',
      StatusCodes.ACCEPTED
    );
  }

  static async getByHousehold(householdId: string, userId: string) {
    const auth = await authorizeHouseholdMember(userId, householdId);
    if (!auth.authorized) return auth.error;

    const chores = await ChoreRepo.getByHousehold(householdId);
    return ApiResponse.success(chores, 'Chores Retrieved', StatusCodes.OK);
  }

  static async getPunchcardMetrics(householdId: string, userId: string) {
    const auth = await authorizeHouseholdMember(userId, householdId);
    if (!auth.authorized) return auth.error;

    const chores = await ChoreRepo.getByHousehold(householdId);
    const punchcardData = computePunchcardMetrics(chores, new Date());

    return ApiResponse.success(
      punchcardData,
      'Punchcard metrics retrieved successfully',
      StatusCodes.OK
    );
  }

  static async nudgeChore(choreId: string, userId: string) {
    const chore = await ChoreRepo.getChoreWithUser(choreId);
    if (!chore) return ApiResponse.error('Chore not found', StatusCodes.NOT_FOUND);

    const auth = await authorizeHouseholdMember(userId, chore.householdId);
    if (!auth.authorized) return auth.error;

    if (chore.completed) {
      return ApiResponse.error('This chore has already been completed', StatusCodes.BAD_REQUEST);
    }

    if (chore.assignedToId === userId) {
      return ApiResponse.error(
        'Cannot send a nudge for your own assigned chore',
        StatusCodes.BAD_REQUEST
      );
    }

    if (chore.assignedToId) {
      const cooldown = await NotificationService.createNudgeWithDailyLimit({
        userId: chore.assignedToId,
        householdId: chore.householdId,
        actorId: userId,
        type: NotificationType.CHORE_NUDGE,
        title: 'Duty reminder',
        body: `You were nudged about "${chore.description}".`,
        metadata: {
          choreId: chore.choreId,
          choreDescription: chore.description,
          route: '/chores',
        },
        dedupeKey: buildChoreNudgeKey(chore.choreId, userId),
      });

      if (!cooldown.allowed) {
        return ApiResponse.error(
          `You can nudge ${chore.assignedTo?.name || 'this flatmate'} once per day for this duty.`,
          StatusCodes.TOO_MANY_REQUESTS,
          cooldown
        );
      }

      void ActivityService.logActivity({
        householdId: chore.householdId,
        userId,
        targetUserId: chore.assignedToId,
        type: ActivityType.NUDGE,
        title: `nudged you for ${chore.description}`,
        description: 'Action required 🔔',
        metadata: { choreId: chore.choreId, choreDescription: chore.description },
      });

      return ApiResponse.success(
        {
          choreId: chore.choreId,
          assignedTo: chore.assignedTo,
          nudgedAt: cooldown.lastNudgedAt,
          lastNudgedAt: cooldown.lastNudgedAt,
          nextAllowedAt: cooldown.nextAllowedAt,
        },
        `Chore nudge sent to ${chore.assignedTo?.name || 'flatmate'}`,
        StatusCodes.OK
      );
    }

    return ApiResponse.success(
      {
        choreId: chore.choreId,
        assignedTo: chore.assignedTo,
        nudgedAt: new Date().toISOString(),
      },
      `Chore nudge sent to ${chore.assignedTo?.name || 'flatmate'}`,
      StatusCodes.OK
    );
  }

  static async delete(choreId: string, userId: string) {
    const chore = await ChoreRepo.getChoreWithUser(choreId);
    if (!chore) return ApiResponse.error('Chore not found', StatusCodes.NOT_FOUND);

    const auth = await authorizeHouseholdMember(userId, chore.householdId);
    if (!auth.authorized) return auth.error;

    if (!canManageChore(chore.assignedToId, userId, auth.membership.role)) {
      return ApiResponse.error(
        'Only the chore owner or a household admin can delete this duty',
        StatusCodes.FORBIDDEN
      );
    }

    await ActivityService.removeChoreActivity(chore.householdId, choreId, chore.description);
    await ChoreRepo.delete(choreId);

    return ApiResponse.success(null, 'Chore Deleted', StatusCodes.OK);
  }
}
