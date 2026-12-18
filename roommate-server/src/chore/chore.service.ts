import { StatusCodes } from "http-status-codes";
import { ApiResponse } from "@src/common/utils/ApiResponse";
import { ChoreRepo } from "@src/chore/chore.repo";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import ChoreDto from "@src/common/dtos/ChoreDto";
import UpdateChoreType from "@src/chore/types/UpdateChoreType";
import {
  calculateChoreKarma,
  getNextDueDate,
  getNextRotatedAssigneeId,
  getPreviousDueDate,
  getStartAndEndOfWeek,
  isRecurringFrequency,
  WeekDayMetric,
} from "@src/chore/utils";
import { ActivityService } from "@src/activities/activity.service";
import { ActivityType, Role } from "@generated/prisma";

function canManageChore(
  assignedToId: string | null,
  userId: string,
  role: Role,
) {
  return role === Role.ADMIN || assignedToId === userId;
}

type ChoreWithAssignee = Awaited<
  ReturnType<typeof ChoreRepo.getByHousehold>
>[number];
type CompletionActivityRecord = Awaited<
  ReturnType<typeof ActivityService.getRecentChoreCompletions>
>[number];

interface CompletionActivityMetadata {
  choreId?: string;
  choreDescription?: string;
  frequency?: string;
  karma?: number;
  rolledOver?: boolean;
  cycleDueDate?: string;
}

function getCompletionMetadata(
  activity: CompletionActivityRecord,
): CompletionActivityMetadata {
  return (activity.metadata as CompletionActivityMetadata | null) ?? {};
}

function getCompletionChoreId(activity: CompletionActivityRecord): string {
  const metadata = getCompletionMetadata(activity);
  return typeof metadata.choreId === "string"
    ? metadata.choreId
    : activity.activityId;
}

function formatPunchcardChore(choreRecord: ChoreWithAssignee) {
  return {
    ...choreRecord,
    assignedToName: choreRecord.assignedTo?.name || "Flatmate",
    karma: calculateChoreKarma(choreRecord.priority, choreRecord.frequency),
  };
}

function summarizeDayCompletions(
  dayStart: Date,
  dayEnd: Date,
  chores: ChoreWithAssignee[],
  completedChoreRecords: ChoreWithAssignee[],
  recentCompletionLogs: CompletionActivityRecord[],
) {
  const logsForDay = recentCompletionLogs.filter((log) => {
    const loggedAt = new Date(log.createdAt);
    return loggedAt >= dayStart && loggedAt <= dayEnd;
  });
  const loggedChoreIds = new Set(logsForDay.map(getCompletionChoreId));

  // Include one-off or seeded completed chores that do not have a matching Activity log on this day
  const unloggedCompletedChores = completedChoreRecords.filter((chore) => {
    const completedDate = chore.completedAt
      ? new Date(chore.completedAt)
      : new Date(chore.nextDue);
    return (
      completedDate >= dayStart &&
      completedDate <= dayEnd &&
      !loggedChoreIds.has(chore.choreId)
    );
  });

  const choresDueOnDay = chores.filter((chore) => {
    const dueDate = new Date(chore.nextDue);
    return dueDate >= dayStart && dueDate <= dayEnd;
  });
  const dueChoreIds = new Set(choresDueOnDay.map((chore) => chore.choreId));

  const completedCount = logsForDay.length + unloggedCompletedChores.length;
  const completedOffScheduleCount =
    unloggedCompletedChores.filter((chore) => !dueChoreIds.has(chore.choreId))
      .length +
    logsForDay.filter((log) => !dueChoreIds.has(getCompletionChoreId(log)))
      .length;
  const totalCount = Math.max(
    choresDueOnDay.length + completedOffScheduleCount,
    completedCount,
  );

  const hasOverdueUnfinished = choresDueOnDay.some(
    (chore) =>
      !chore.completed &&
      new Date(chore.nextDue) < dayEnd &&
      !loggedChoreIds.has(chore.choreId),
  );

  return {
    completedCount,
    totalCount,
    hasCompleted: completedCount > 0,
    hasOverdueUnfinished,
  };
}

function resolveLatestCompletedChore(
  householdId: string,
  choresById: Map<string, ChoreWithAssignee>,
  completedChoreRecords: ChoreWithAssignee[],
  recentCompletionLogs: CompletionActivityRecord[],
) {
  const latestChoreRecord = completedChoreRecords[0] || null;
  const latestCompletionLog = recentCompletionLogs[0] || null;

  const latestChoreTimestamp = latestChoreRecord
    ? new Date(
        latestChoreRecord.completedAt || latestChoreRecord.nextDue,
      ).getTime()
    : -1;
  const latestLogTimestamp = latestCompletionLog
    ? new Date(latestCompletionLog.createdAt).getTime()
    : -1;

  if (latestLogTimestamp >= latestChoreTimestamp && latestCompletionLog) {
    const metadata = getCompletionMetadata(latestCompletionLog);
    const loggedChoreId = getCompletionChoreId(latestCompletionLog);
    const matchingChore = choresById.get(loggedChoreId);
    const description =
      (typeof metadata.choreDescription === "string" &&
        metadata.choreDescription) ||
      matchingChore?.description ||
      latestCompletionLog.title.replace(/^stamped\s+/i, "");

    return {
      choreId: loggedChoreId,
      description,
      frequency:
        (typeof metadata.frequency === "string" && metadata.frequency) ||
        matchingChore?.frequency ||
        "weekly",
      nextDue: matchingChore?.nextDue || latestCompletionLog.createdAt,
      completed: true,
      completedAt: latestCompletionLog.createdAt,
      householdId,
      assignedToId: latestCompletionLog.userId,
      assignedToName:
        latestCompletionLog.user?.name ||
        matchingChore?.assignedTo?.name ||
        "Flatmate",
      priority: matchingChore?.priority || "MEDIUM",
      notes: matchingChore?.notes || null,
      karma:
        typeof metadata.karma === "number"
          ? metadata.karma
          : calculateChoreKarma(
              matchingChore?.priority,
              matchingChore?.frequency,
            ),
      rolledOver: Boolean(metadata.rolledOver),
    };
  }

  if (latestChoreRecord) {
    return {
      ...formatPunchcardChore(latestChoreRecord),
      rolledOver: false,
    };
  }

  return null;
}

export class ChoreService {
  static async add(addChoreRequest: ChoreDto) {
    if (addChoreRequest.assignedToId) {
      const isMember = await HouseholdMemberRepo.isExistingUser(
        addChoreRequest.assignedToId,
        addChoreRequest.householdId,
      );
      if (!isMember) {
        return ApiResponse.error(
          "Assigned user does not belong to this household",
          StatusCodes.BAD_REQUEST,
        );
      }
    }

    if (!addChoreRequest?.nextDue) {
      addChoreRequest = {
        ...addChoreRequest,
        nextDue: new Date(),
      };
    }

    const createdChore = await ChoreRepo.create(addChoreRequest);

    return ApiResponse.success(
      createdChore,
      "Chore Created",
      StatusCodes.CREATED,
    );
  }

  static async completeChore(
    updateChoreRequest: UpdateChoreType,
    userId: string,
  ) {
    const existingChore = await ChoreRepo.getChoreWithUser(
      updateChoreRequest.choreId || "",
    );

    if (!existingChore)
      return ApiResponse.error("Chore not found", StatusCodes.NOT_FOUND);

    if (userId) {
      const isMember = await HouseholdMemberRepo.isExistingUser(
        userId,
        existingChore.householdId,
    const membership = await HouseholdMemberRepo.isExistingUser(
      userId,
      chore.householdId,
    );
    if (!membership) {
      return ApiResponse.error(
        "You do not belong to this household",
        StatusCodes.FORBIDDEN,
      );
    }

    if (!canManageChore(chore.assignedToId, userId, membership.role)) {
      return ApiResponse.error(
        "Only the chore owner or a household admin can update this duty",
        StatusCodes.FORBIDDEN,
      );
    }

    if (
      updateChoreRequest.assignedToId !== undefined &&
      updateChoreRequest.assignedToId !== null
    ) {
      const assigneeMembership = await HouseholdMemberRepo.isExistingUser(
        updateChoreRequest.assignedToId,
        chore.householdId,
      );
      if (!assigneeMembership) {
        return ApiResponse.error(
          "Assigned user does not belong to this household",
          StatusCodes.BAD_REQUEST,
        );
      }
    }

    const { rotateAssignee, ...choreUpdates } = updateChoreRequest;

    // Manual "Reschedule" flow
    if (choreUpdates.nextDue) {
      choreUpdates.nextDue = new Date(choreUpdates.nextDue);
    }

    const isCompletionAction =
      choreUpdates.completed === true && !choreUpdates.nextDue;
    const isUnstampAction =
      choreUpdates.completed === false && !choreUpdates.nextDue;
    const effectiveFrequency =
      choreUpdates.frequency ?? existingChore.frequency;
    const isRecurringChore = isRecurringFrequency(effectiveFrequency);
    const shouldRollOverCycle = isCompletionAction && isRecurringChore;

    let completedCycleDueDate: Date | undefined;
    if (shouldRollOverCycle) {
      completedCycleDueDate = existingChore.nextDue
        ? new Date(existingChore.nextDue)
        : new Date();
      choreUpdates.nextDue = getNextDueDate(
        completedCycleDueDate,
        effectiveFrequency,
      );
      choreUpdates.completed = false;
      choreUpdates.completedAt = new Date();

      if (rotateAssignee && !choreUpdates.assignedToId) {
        const members = await HouseholdMemberRepo.getByHouseholdId(
          existingChore.householdId,
        );
        const nextAssigneeId = getNextRotatedAssigneeId(
          existingChore.assignedToId,
          members.map((member) => member.userId),
        );
        if (nextAssigneeId) {
          choreUpdates.assignedToId = nextAssigneeId;
        }
      }
    } else if (isUnstampAction && isRecurringChore) {
      // Revert only the latest cycle completion and restore the previous due date
      const revertedCompletion =
        await ActivityService.revertLatestChoreCompletion?.(
          existingChore.householdId,
          existingChore.choreId,
        );
      if (revertedCompletion?.cycleDueDate) {
        choreUpdates.nextDue = revertedCompletion.cycleDueDate;
      } else if (existingChore.nextDue) {
        choreUpdates.nextDue = getPreviousDueDate(
          new Date(existingChore.nextDue),
          effectiveFrequency,
        );
      }
      choreUpdates.completed = false;
      choreUpdates.completedAt = null;
    }

    const updatedChore = await ChoreRepo.update(choreUpdates);
    const karmaEarned = calculateChoreKarma(
      updatedChore.priority ?? existingChore.priority,
      updatedChore.frequency ?? effectiveFrequency,
    );

    const targetHouseholdId =
      updatedChore.householdId || existingChore.householdId;
    const targetDescription =
      updatedChore.description || existingChore.description;
    const actorUserId =
      userId || updatedChore.assignedToId || existingChore.assignedToId;

    if (isCompletionAction && actorUserId) {
      if (!shouldRollOverCycle) {
        // Deduplicate one-off completion activity if toggled multiple times
        await ActivityService.removeChoreActivity(
          targetHouseholdId,
          updatedChore.choreId,
          targetDescription,
        );
      }

      await ActivityService.logActivity({
        householdId: targetHouseholdId,
        userId: actorUserId,
        type: ActivityType.CHORE_COMPLETED,
        title: `stamped ${targetDescription}`,
        description: `+${karmaEarned} House Karma awarded`,
        metadata: {
          karma: karmaEarned,
          choreId: updatedChore.choreId,
          choreDescription: targetDescription,
          frequency: effectiveFrequency,
          ...(completedCycleDueDate
            ? { cycleDueDate: completedCycleDueDate.toISOString() }
            : {}),
          ...(shouldRollOverCycle && updatedChore.nextDue
            ? { nextDueDate: new Date(updatedChore.nextDue).toISOString() }
            : {}),
          ...(choreUpdates.completedAt
            ? {
                completedAt: new Date(choreUpdates.completedAt).toISOString(),
              }
            : {}),
          rolledOver: shouldRollOverCycle,
        },
      });
    } else if (updateChoreRequest.completed === false && !isRecurringChore) {
      // Remove completion activities when a one-off chore is unstamped
      await ActivityService.removeChoreActivity(
        targetHouseholdId,
        updatedChore.choreId,
        targetDescription,
      );
    }

    return ApiResponse.success(
      {
        ...updatedChore,
        karmaEarned,
        rolledOver: shouldRollOverCycle,
        ...(completedCycleDueDate
          ? { previousDue: completedCycleDueDate }
          : {}),
      },
      shouldRollOverCycle ? "Chore Completed & Rolled Over" : "Chore Updated",
      StatusCodes.ACCEPTED,
    );
  }

  static async getByHousehold(householdId: string) {
    const chores = await ChoreRepo.getByHousehold(householdId);

    return ApiResponse.success(chores, "Chores Retrieved", StatusCodes.OK);
  }

  static async getPunchcardMetrics(householdId: string, userId: string) {
    const isMember = await HouseholdMemberRepo.isExistingUser(
      userId,
      householdId,
    );
    if (!isMember) {
      return ApiResponse.error(
        "You do not belong to this household",
        StatusCodes.FORBIDDEN,
      );
    }

    const [chores, recentCompletionLogs] = await Promise.all([
      ChoreRepo.getByHousehold(householdId),
      ActivityService.getRecentChoreCompletions?.(householdId, 31) ??
        Promise.resolve([]),
    ]);
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
    );
    const todayEnd = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );

    // 1. Incomplete & Completed partition
    const incompleteChores = chores
      .filter((chore) => !chore.completed)
      .sort((a, b) => {
        if (a.priority === "HIGH" && b.priority !== "HIGH") return -1;
        if (b.priority === "HIGH" && a.priority !== "HIGH") return 1;
        return new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime();
      });

    const completedChoreRecords = chores
      .filter((chore) => chore.completed)
      .sort((a, b) => {
        const timeB = new Date(b.completedAt || b.nextDue).getTime();
        const timeA = new Date(a.completedAt || a.nextDue).getTime();
        return timeB - timeA;
      });

    const choresById = new Map(chores.map((chore) => [chore.choreId, chore]));

    // 2. Active, Next, and Recently Completed chores
    const activeChore = incompleteChores[0]
      ? formatPunchcardChore(incompleteChores[0])
      : null;
    const nextChore = incompleteChores[1]
      ? formatPunchcardChore(incompleteChores[1])
      : null;
    const recentCompletedChore = resolveLatestCompletedChore(
      householdId,
      choresById,
      completedChoreRecords,
      recentCompletionLogs,
    );

    // 3. Consecutive Daily Duty Compliance Streak
    let currentStreakDays = 0;
    const todaySummary = summarizeDayCompletions(
      todayStart,
      todayEnd,
      chores,
      completedChoreRecords,
      recentCompletionLogs,
    );

    if (todaySummary.hasCompleted) {
      currentStreakDays += 1;
    }

    for (let offset = 1; offset <= 30; offset++) {
      const dayStart = new Date(todayStart);
      dayStart.setDate(todayStart.getDate() - offset);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const daySummary = summarizeDayCompletions(
        dayStart,
        dayEnd,
        chores,
        completedChoreRecords,
        recentCompletionLogs,
      );

      if (daySummary.totalCount === 0) {
        continue; // Rest day / grace period keeps streak alive
      }

      if (daySummary.hasCompleted && !daySummary.hasOverdueUnfinished) {
        currentStreakDays += 1;
      } else if (daySummary.hasOverdueUnfinished) {
        break;
      }
    }

    const totalCompletedCount = Math.max(
      completedChoreRecords.length,
      recentCompletionLogs.length,
    );
    const streakCount = Math.max(
      currentStreakDays,
      totalCompletedCount > 0 ? 1 : 0,
    );
    const streakLabel =
      streakCount > 0 ? `${streakCount}-Day Streak` : "House Streak";

    // 4. Dynamic 7-Day Current Week Calendar (Mon to Sun)
    const { monday } = getStartAndEndOfWeek(now);
    const weekDays: WeekDayMetric[] = ["M", "T", "W", "T", "F", "S", "S"].map(
      (dayLetter, idx) => {
        const dayDate = new Date(monday);
        dayDate.setDate(monday.getDate() + idx);
        const dayDateStart = new Date(
          dayDate.getFullYear(),
          dayDate.getMonth(),
          dayDate.getDate(),
          0,
          0,
          0,
        );
        const dayDateEnd = new Date(
          dayDate.getFullYear(),
          dayDate.getMonth(),
          dayDate.getDate(),
          23,
          59,
          59,
          999,
        );

        const isToday =
          dayDateStart.getTime() <= now.getTime() &&
          now.getTime() <= dayDateEnd.getTime();
        const isPast = dayDateEnd.getTime() < now.getTime();
        const isFuture = dayDateStart.getTime() > now.getTime();

        const daySummary = summarizeDayCompletions(
          dayDateStart,
          dayDateEnd,
          chores,
          completedChoreRecords,
          recentCompletionLogs,
        );
        const dayCompletedCount = daySummary.completedCount;
        const dayTotalCount = daySummary.totalCount;

        let status: WeekDayMetric["status"] = "rest";
        if (isToday) {
          if (dayTotalCount > 0 && dayCompletedCount >= dayTotalCount) {
            status = "today-done";
          } else if (dayTotalCount > 0) {
            status = "pending";
          } else {
            status = "rest";
          }
        } else if (isPast) {
          if (dayTotalCount > 0 && dayCompletedCount >= dayTotalCount) {
            status = "completed";
          } else if (dayTotalCount > 0 && dayCompletedCount < dayTotalCount) {
            status = "missed";
          } else {
            status = "rest";
          }
        } else if (isFuture) {
          status = dayTotalCount > 0 ? "upcoming" : "rest";
        }

        return {
          day: dayLetter,
          date: dayDateStart.toISOString().split("T")[0],
          isToday,
          status,
          completedCount: dayCompletedCount,
          totalCount: dayTotalCount,
        };
      },
    );

    // 5. Rhythm Percentage
    const thisWeekChores = weekDays.reduce((acc, d) => acc + d.totalCount, 0);
    const thisWeekCompleted = weekDays.reduce(
      (acc, d) => acc + d.completedCount,
      0,
    );
    const totalAllChores = chores.length;

    const rhythmTotal =
      thisWeekChores > 0
        ? thisWeekChores
        : totalAllChores > 0
          ? totalAllChores
          : 1;
    const rhythmCompleted =
      thisWeekChores > 0 ? thisWeekCompleted : totalCompletedCount;
    const rhythmPercent = Math.min(
      Math.round((rhythmCompleted / rhythmTotal) * 100),
      100,
    );

    const punchcardData = {
      streak: {
        streakDays: streakCount,
        streakLabel,
      },
      rhythm: {
        totalCount: rhythmTotal,
        completedCount: rhythmCompleted,
        rhythmPercent,
        weekDays,
      },
      activeChore,
      nextChore,
      recentCompletedChore,
      nextRotationNote: nextChore
        ? {
            assigneeName: nextChore.assignedToName || "Flatmate",
            description: nextChore.description,
            nextDue: nextChore.nextDue,
          }
        : null,
    };

    return ApiResponse.success(
      punchcardData,
      "Punchcard metrics retrieved successfully",
      StatusCodes.OK,
    );
  }

  static async nudgeChore(choreId: string, userId: string) {
    const chore = await ChoreRepo.getChoreWithUser(choreId);
    if (!chore) {
      return ApiResponse.error("Chore not found", StatusCodes.NOT_FOUND);
    }

    const isMember = await HouseholdMemberRepo.isExistingUser(
      userId,
      chore.householdId,
    );
    if (!isMember) {
      return ApiResponse.error(
        "You do not belong to this household",
        StatusCodes.FORBIDDEN,
      );
    }

    if (chore.completed) {
      return ApiResponse.error(
        "This chore has already been completed",
        StatusCodes.BAD_REQUEST,
      );
    }

    if (chore.assignedToId === userId) {
      return ApiResponse.error(
        "Cannot send a nudge for your own assigned chore",
        StatusCodes.BAD_REQUEST,
      );
    }

    if (chore.assignedToId) {
      void ActivityService.logActivity({
        householdId: chore.householdId,
        userId: userId,
        targetUserId: chore.assignedToId,
        type: ActivityType.NUDGE,
        title: `nudged you for ${chore.description}`,
        description: "Action required 🔔",
        metadata: {
          choreId: chore.choreId,
          choreDescription: chore.description,
        },
      });
    }

    return ApiResponse.success(
      {
        choreId: chore.choreId,
        assignedTo: chore.assignedTo,
        nudgedAt: new Date().toISOString(),
      },
      `Chore nudge sent to ${chore.assignedTo?.name || "flatmate"}`,
      StatusCodes.OK,
    );
  }

  static async delete(choreId: string, userId: string) {
    const chore = await ChoreRepo.getChoreWithUser(choreId);

    if (!chore)
      return ApiResponse.error("Chore not found", StatusCodes.NOT_FOUND);

    const membership = await HouseholdMemberRepo.isExistingUser(
      userId,
      chore.householdId,
    );
    if (!membership) {
      return ApiResponse.error(
        "You do not belong to this household",
        StatusCodes.FORBIDDEN,
      );
    }

    if (!canManageChore(chore.assignedToId, userId, membership.role)) {
      return ApiResponse.error(
        "Only the chore owner or a household admin can delete this duty",
        StatusCodes.FORBIDDEN,
      );
    }

    await ActivityService.removeChoreActivity(
      chore.householdId,
      choreId,
      chore.description,
    );
    await ChoreRepo.delete(choreId);

    return ApiResponse.success(null, "Chore Deleted", StatusCodes.OK);
  }
}
