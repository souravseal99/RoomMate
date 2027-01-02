import prisma from "@common/utils/prisma";
import { Role } from "@generated/prisma";
import { nanoid } from "nanoid";

import { ledgerTimestampFilter, type LedgerDateRange } from "./ledgerDateRange";

export class HouseholdRepository {
  static async create(
    name: string,
    userId: string,
    role?: Role,
    settings?: any,
  ) {
    const defaultExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const mergedSettings = {
      ...(settings || {}),
      inviteCodeExpiresAt:
        (settings && settings.inviteCodeExpiresAt) || defaultExpiresAt,
      inviteCodeCreatedAt: new Date().toISOString(),
    };

    return await prisma.household.create({
      data: {
        name,
        inviteCode: nanoid(8),
        settings: mergedSettings,

        members: {
          create: {
            userId: userId,
            role: role || Role.MEMBER,
          },
        },
      },
      include: { members: true },
    });
  }

  static async update(
    householdId: string,
    updateData: { name?: string; settings?: any },
  ) {
    return await prisma.household.update({
      where: { householdId },
      data: {
        ...(updateData.name !== undefined && { name: updateData.name }),
        ...(updateData.settings !== undefined && {
          settings: updateData.settings,
        }),
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                userId: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  static async getHouseholdByInviteCode(inviteCode: string) {
    return await prisma.household.findUnique({ where: { inviteCode } });
  }

  static async getHouseholdsByUser(userId: string) {
    return await prisma.household.findMany({
      where: { members: { some: { userId } } },
      include: {
        members: {
          include: {
            user: {
              select: {
                userId: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  static async getLedgerRecords(
    householdId: string,
    range: LedgerDateRange = {},
  ) {
    const dateFilter = ledgerTimestampFilter(range);
    const expenses = await prisma.expense.findMany({
      where: { householdId, ...(dateFilter && { createdAt: dateFilter }) },
      include: {
        paidBy: { select: { name: true, email: true } },
        splits: {
          include: { user: { select: { name: true, email: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const settlements = await prisma.settlement.findMany({
      where: { householdId, ...(dateFilter && { createdAt: dateFilter }) },
      include: {
        fromUser: { select: { name: true, email: true } },
        toUser: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const chores = await prisma.chore.findMany({
      where: { householdId, ...(dateFilter && { nextDue: dateFilter }) },
      include: {
        assignedTo: { select: { name: true, email: true } },
      },
      orderBy: { nextDue: "asc" },
    });
    return { expenses, settlements, chores };
  }

  static async getHouseholdById(householdId: string) {
    return await prisma.household.findFirst({
      where: { householdId },
    });
  }

  static async findNamesLikeByUser(userId: string, baseName: string) {
    return await prisma.household.findMany({
      where: {
        members: { some: { userId: userId, role: Role.ADMIN } },
        OR: [{ name: baseName }, { name: { startsWith: `${baseName} (` } }],
      },
      select: { name: true },
    });
  }

  static async delete(householdId: string) {
    return await prisma.$transaction([
      prisma.householdMember.deleteMany({ where: { householdId } }),
      prisma.expenseSplit.deleteMany({ where: { expense: { householdId } } }),
      prisma.expense.deleteMany({ where: { householdId } }),
      prisma.chore.deleteMany({ where: { householdId } }),
      prisma.inventoryItem.deleteMany({ where: { householdId } }),
      prisma.shoppingCart.deleteMany({ where: { householdId } }),
      prisma.settlement.deleteMany({ where: { householdId } }),
      prisma.household.delete({ where: { householdId } }),
    ]);
  }

  static async getKitchenTable(householdId: string) {
    const household = await prisma.household.findUnique({
      where: { householdId },
      select: { settings: true },
    });
    return (household?.settings as any)?.kitchenTable || null;
  }

  static async updateKitchenTable(householdId: string, kitchenTableData: any) {
    const household = await prisma.household.findUnique({
      where: { householdId },
      select: { settings: true },
    });
    const currentSettings = (household?.settings as Record<string, any>) || {};
    const updatedSettings = {
      ...currentSettings,
      kitchenTable: kitchenTableData,
    };
    await prisma.household.update({
      where: { householdId },
      data: { settings: updatedSettings },
    });
    return kitchenTableData;
  }

  static async rotateInviteCode(
    householdId: string,
    newInviteCode: string,
    expiresAt: Date,
  ) {
    const household = await prisma.household.findUnique({
      where: { householdId },
      select: { settings: true },
    });
    const currentSettings = (household?.settings as Record<string, any>) || {};
    const updatedSettings = {
      ...currentSettings,
      inviteCodeExpiresAt: expiresAt.toISOString(),
      inviteCodeRotatedAt: new Date().toISOString(),
    };
    return await prisma.household.update({
      where: { householdId },
      data: {
        inviteCode: newInviteCode,
        settings: updatedSettings,
      },
    });
  }
}
