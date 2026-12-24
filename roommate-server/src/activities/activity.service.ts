import { StatusCodes } from "http-status-codes";
import { ApiResponse } from "@common/utils/ApiResponse";
import { ActivityRepo, CreateActivityDto } from "@src/activities/activity.repo";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import prisma from "@common/utils/prisma";
import { ActivityType, Prisma } from "@generated/prisma";
import { householdEventHub } from "@src/events/householdEventHub";

export interface FormattedReactionSummary {
  emoji: string;
  count: number;
}

export interface FormattedActivityItem {
  id: string;
  type: ActivityType;
  title: string;
  description: string | null;
  metadata: Prisma.JsonValue;
  createdAt: string;
  user: {
    userId: string;
    name: string;
    email: string;
  };
  isPrivate: boolean;
  totalReactionCount: number;
  dominantEmoji: string;
  userReactedEmoji: string | null;
  userReacted: boolean;
  reactions: FormattedReactionSummary[];
}

export class ActivityService {
  /**
   * Retrieve the household activity feed.
   * Scoped to the requesting household member and applies private recipient filtering.
   */
  static async getFeed(
    householdId: string,
    currentUserId: string,
    filter?: string,
  ) {
    const membership = await HouseholdMemberRepo.isExistingUser(
      currentUserId,
      householdId,
    );
    if (!membership) {
      return ApiResponse.error(
        "You do not belong to this household",
        StatusCodes.FORBIDDEN,
      );
    }

    const rawActivities = await ActivityRepo.findFeed(
      householdId,
      currentUserId,
      filter,
      25,
    );

    const formatted: FormattedActivityItem[] = rawActivities.map((item) => {
      // Aggregate reactions by emoji
      const emojiCounts = new Map<string, number>();
      let userEmoji: string | null = null;

      for (const reaction of item.reactions) {
        emojiCounts.set(
          reaction.emoji,
          (emojiCounts.get(reaction.emoji) || 0) + 1,
        );
        if (reaction.userId === currentUserId) {
          userEmoji = reaction.emoji;
        }
      }

      const reactionsSummary: FormattedReactionSummary[] = Array.from(
        emojiCounts.entries(),
      ).map(([emoji, count]) => ({
        emoji,
        count,
      }));

      // Find dominant emoji (highest count) or fallback
      let dominant = "❤️";
      let maxCount = 0;
      for (const [emoji, cnt] of emojiCounts.entries()) {
        if (cnt > maxCount) {
          maxCount = cnt;
          dominant = emoji;
        }
      }

      return {
        id: item.activityId,
        type: item.type,
        title: item.title,
        description: item.description,
        metadata: item.metadata,
        createdAt: item.createdAt.toISOString(),
        user: item.user,
        isPrivate: Boolean(item.targetUserId),
        totalReactionCount: item.reactions.length,
        dominantEmoji: dominant,
        userReactedEmoji: userEmoji,
        userReacted: Boolean(userEmoji),
        reactions: reactionsSummary,
      };
    });

    return ApiResponse.success(
      { activities: formatted },
      "Activity feed fetched successfully",
      StatusCodes.OK,
    );
  }

  /**
   * Toggle or change a user's emoji reaction on an activity item.
   * Strictly enforces the rule: 1 emoji per user per activity item.
   */
  static async toggleReaction(
    householdId: string,
    activityId: string,
    userId: string,
    emoji: string,
  ) {
    const membership = await HouseholdMemberRepo.isExistingUser(
      userId,
      householdId,
    );
    if (!membership) {
      return ApiResponse.error(
        "You do not belong to this household",
        StatusCodes.FORBIDDEN,
      );
    }

    if (!emoji || typeof emoji !== "string") {
      return ApiResponse.error(
        "A valid emoji string is required",
        StatusCodes.BAD_REQUEST,
      );
    }

    const cleanEmoji = emoji.trim();

    const activity = await ActivityRepo.findVisibleActivity(
      householdId,
      activityId,
    );
    if (!activity) {
      return ApiResponse.error("Activity not found", StatusCodes.NOT_FOUND);
    }

    const existing = await ActivityRepo.findUserReaction(activityId, userId);

    if (existing) {
      if (existing.emoji === cleanEmoji) {
        // Toggle off if same emoji clicked again
        await ActivityRepo.deleteReaction(activityId, userId);
      } else {
        // Replace with new emoji if different
        await ActivityRepo.updateReaction(activityId, userId, cleanEmoji);
      }
    } else {
      // Create new reaction
      await ActivityRepo.createReaction(activityId, userId, cleanEmoji);
    }

    // Return updated reaction stats for the activity
    const updatedReactions =
      await ActivityRepo.getReactionsByActivity(activityId);
    const emojiCounts = new Map<string, number>();
    let userEmoji: string | null = null;

    for (const r of updatedReactions) {
      emojiCounts.set(r.emoji, (emojiCounts.get(r.emoji) || 0) + 1);
      if (r.userId === userId) {
        userEmoji = r.emoji;
      }
    }

    const summary: FormattedReactionSummary[] = Array.from(
      emojiCounts.entries(),
    ).map(([em, cnt]) => ({
      emoji: em,
      count: cnt,
    }));

    let dominant = "❤️";
    let max = 0;
    for (const [em, cnt] of emojiCounts.entries()) {
      if (cnt > max) {
        max = cnt;
        dominant = em;
      }
    }

    householdEventHub.publish({
      householdId,
      action: "REACTION_TOGGLED",
      payload: { actorId: userId, activityId, emoji: cleanEmoji },
    });

    return ApiResponse.success(
      {
        activityId,
        totalReactionCount: updatedReactions.length,
        dominantEmoji: dominant,
        userReactedEmoji: userEmoji,
        userReacted: Boolean(userEmoji),
        reactions: summary,
      },
      "Reaction updated successfully",
      StatusCodes.OK,
    );
  }

  /**
   * Helper to log an activity event from other domain services.
   */
  static async logActivity(data: CreateActivityDto) {
    try {
      return await ActivityRepo.create(data);
    } catch (err) {
      console.error("Failed to log household activity:", err);
      return null;
    }
  }

  static async removeChoreActivity(
    householdId: string,
    choreId: string,
    choreDescription?: string,
  ): Promise<void> {
    try {
      await prisma.activity.deleteMany({
        where: {
          householdId,
          type: ActivityType.CHORE_COMPLETED,
          OR: [
            {
              metadata: {
                path: ["choreId"],
                equals: choreId,
              },
            },
            ...(choreDescription
              ? [
                  {
                    title: { contains: choreDescription },
                  },
                ]
              : []),
          ],
        },
      });
    } catch (err) {
      console.warn("[ActivityService] removeChoreActivity failed:", err);
    }
  }
}
