import { StatusCodes } from "http-status-codes";
import { User } from "@generated/prisma";
import { ApiResponse } from "@common/utils/ApiResponse";
import sanitizeUser from "@common/utils/sanitizeUser";
import { UserRepo } from "@src/users/user.repo";
import prisma from "@src/common/utils/prisma";

export class UserService {
  static async profile(userId: string) {
    const userRecord =
      (await UserRepo.getUserWithDetails(userId)) ||
      (await UserRepo.getUserById(userId));

    if (!userRecord)
      return ApiResponse.error("User not found", StatusCodes.NOT_FOUND, {
        userId: userId,
      });

    let choresCompleted = 0;
    try {
      choresCompleted = await prisma.chore.count({
        where: { assignedToId: userId, completed: true },
      });
    } catch {
      choresCompleted = 0;
    }

    const rawHouseholds = (userRecord as any).households || [];
    const households = rawHouseholds.map((h: any) => ({
      householdId: h.householdId,
      name: h.household?.name || "Household",
      role: h.role,
      memberCount: h.household?._count?.members || 1,
      createdAt: h.household?.createdAt,
    }));

    const profileData = {
      ...sanitizeUser(userRecord),
      households,
      stats: {
        choresCompleted,
        spacesCount: households.length,
      },
    };

    return ApiResponse.success(profileData, `Hello ${userRecord.name}`);
  }

  static async updateProfile(userId: string, data: { name?: string }) {
    if (
      !data.name ||
      typeof data.name !== "string" ||
      data.name.trim().length < 2
    ) {
      return ApiResponse.error(
        "Name must be at least 2 characters long",
        StatusCodes.BAD_REQUEST,
      );
    }

    if (data.name.trim().length > 50) {
      return ApiResponse.error(
        "Name cannot exceed 50 characters",
        StatusCodes.BAD_REQUEST,
      );
    }

    try {
      const updated = await UserRepo.updateUser(userId, {
        name: data.name.trim(),
      });
      return ApiResponse.success(
        sanitizeUser(updated),
        "Profile updated successfully",
      );
    } catch (error) {
      return ApiResponse.error(
        "Failed to update profile",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }

  static async deleteAccount(userId: string) {
    try {
      const adminMemberships = await prisma.householdMember.findMany({
        where: { userId, role: "ADMIN" },
        include: {
          household: {
            include: {
              members: true,
            },
          },
        },
      });

      for (const m of adminMemberships) {
        const adminCount = m.household.members.filter(
          (mem) => mem.role === "ADMIN",
        ).length;
        if (adminCount === 1 && m.household.members.length > 1) {
          return ApiResponse.error(
            `Cannot delete account: You are the sole administrator of "${m.household.name}". Please transfer admin rights before deleting your account.`,
            StatusCodes.BAD_REQUEST,
          );
        }
      }

      await UserRepo.deleteUser(userId);
      return ApiResponse.success(null, "Account successfully deleted");
    } catch (error) {
      return ApiResponse.error(
        "Failed to delete account",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }

  static async getPreferences(userId: string) {
    const user = await UserRepo.getUserById(userId);
    if (!user)
      return ApiResponse.error("User not found", StatusCodes.NOT_FOUND);

    const stored = (user as any).preferences || {};
    return ApiResponse.success(
      {
        theme: stored.theme || "bento-terracotta",
        currency: stored.currency || "USD",
        dateFormat: stored.dateFormat || "MM/DD/YYYY",
        measurementUnit: stored.measurementUnit || "Metric",
        notifications: stored.notifications || {
          choreAssigned: true,
          choreDue: true,
          expenseAdded: true,
          settlementConfirmed: true,
          lowStockAlerts: true,
          frequency: "instant",
        },
        paymentHandles: stored.paymentHandles || {},
      },
      "Preferences retrieved",
    );
  }

  static async updatePreferences(userId: string, prefs: any) {
    const user = await UserRepo.getUserById(userId);
    if (!user) {
      return ApiResponse.error("User not found", StatusCodes.NOT_FOUND);
    }
    if (!prefs || typeof prefs !== "object" || Array.isArray(prefs)) {
      return ApiResponse.error(
        "Invalid preferences payload",
        StatusCodes.BAD_REQUEST,
      );
    }

    const allowed = new Set([
      "theme",
      "currency",
      "dateFormat",
      "measurementUnit",
      "notifications",
      "paymentHandles",
    ]);
    if (Object.keys(prefs).some((key) => !allowed.has(key))) {
      return ApiResponse.error(
        "Unsupported preference field",
        StatusCodes.BAD_REQUEST,
      );
    }

    const next = { ...((user as any).preferences || {}), ...prefs };
    if (prefs.paymentHandles !== undefined) {
      if (
        !prefs.paymentHandles ||
        typeof prefs.paymentHandles !== "object" ||
        Array.isArray(prefs.paymentHandles)
      ) {
        return ApiResponse.error(
          "Invalid payment handles",
          StatusCodes.BAD_REQUEST,
        );
      }

      const patterns: Record<string, RegExp> = {
        upiId: /^[\w.-]{2,256}@[\w.-]{2,64}$/,
        venmoUsername: /^[A-Za-z0-9_-]{1,30}$/,
        revolutTag: /^[A-Za-z0-9_-]{2,30}$/,
        paypalUsername: /^[A-Za-z0-9._-]{1,50}$/,
        cashAppTag: /^[A-Za-z0-9_]{1,20}$/,
      };
      const handles: Record<string, string> = {};
      for (const field of Object.keys(prefs.paymentHandles)) {
        if (!Object.hasOwn(patterns, field)) {
          return ApiResponse.error(
            "Unsupported payment handle",
            StatusCodes.BAD_REQUEST,
          );
        }
      }
      for (const field of Object.keys(patterns)) {
        const raw = prefs.paymentHandles[field];
        if (raw === undefined || raw === null || raw === "") {
          continue;
        }
        if (typeof raw !== "string" || raw.trim().length > 100) {
          return ApiResponse.error(
            `Invalid ${field}`,
            StatusCodes.BAD_REQUEST,
          );
        }
        const value = raw
          .trim()
          .replace(field === "cashAppTag" ? /^\$/ : /^@/, "");
        if (!patterns[field].test(value)) {
          return ApiResponse.error(
            `Invalid ${field} format`,
            StatusCodes.BAD_REQUEST,
          );
        }
        handles[field] = value;
      }
      next.paymentHandles = handles;
    }

    try {
      await UserRepo.updatePreferences(userId, next);
      return ApiResponse.success(next, "Preferences updated successfully");
    } catch {
      return ApiResponse.error(
        "Failed to update preferences",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }

  static async getUsers() {
    const userRecords: User[] | null = await UserRepo.getAllUsers();

    if (!userRecords)
      return ApiResponse.error("User not found", StatusCodes.NOT_FOUND);

    const sanitisedUsers = userRecords.map((user) => sanitizeUser(user));

    return ApiResponse.success(sanitisedUsers);
  }
}
