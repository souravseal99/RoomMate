import prisma from '@common/utils/prisma';
import { Prisma, Role } from '@generated/prisma/client';
import { nanoid } from 'nanoid';
import type {
  HouseholdUpdateData,
  KitchenTableState,
  LedgerData,
} from '@src/households/household.types';

export class HouseholdRepository {
  static async create(
    name: string,
    userId: string,
    role?: Role,
    settings?: Record<string, unknown>
  ) {
    const defaultExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const mergedSettings = {
      ...(settings || {}),
      inviteCodeExpiresAt: (settings && settings.inviteCodeExpiresAt) || defaultExpiresAt,
      inviteCodeCreatedAt: new Date().toISOString(),
    } as Prisma.InputJsonValue;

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

  static async update(householdId: string, updateData: HouseholdUpdateData) {
    return await prisma.household.update({
      where: { householdId },
      data: {
        ...(updateData.name !== undefined && { name: updateData.name }),
        ...(updateData.settings !== undefined && {
          settings: updateData.settings as Prisma.InputJsonValue,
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

  static async getKitchenTable(householdId: string): Promise<KitchenTableState | null> {
    const household = await prisma.household.findUnique({
      where: { householdId },
      select: { settings: true },
    });
    const settings = household?.settings as Record<string, unknown> | null;
    return (settings?.kitchenTable as KitchenTableState) || null;
  }

  static async updateKitchenTable(
    householdId: string,
    kitchenTableData: KitchenTableState
  ): Promise<KitchenTableState> {
    const household = await prisma.household.findUnique({
      where: { householdId },
      select: { settings: true },
    });
    const currentSettings = (household?.settings as Record<string, unknown>) || {};
    const updatedSettings = {
      ...currentSettings,
      kitchenTable: kitchenTableData,
    } as unknown as Prisma.InputJsonValue;
    await prisma.household.update({
      where: { householdId },
      data: { settings: updatedSettings },
    });
    return kitchenTableData;
  }

  static async rotateInviteCode(householdId: string, newInviteCode: string, expiresAt: Date) {
    const household = await prisma.household.findUnique({
      where: { householdId },
      select: { settings: true },
    });
    const currentSettings = (household?.settings as Record<string, unknown>) || {};
    const updatedSettings = {
      ...currentSettings,
      inviteCodeExpiresAt: expiresAt.toISOString(),
      inviteCodeRotatedAt: new Date().toISOString(),
    } as Prisma.InputJsonValue;
    return await prisma.household.update({
      where: { householdId },
      data: {
        inviteCode: newInviteCode,
        settings: updatedSettings,
      },
    });
  }

  static async getLedgerData(householdId: string): Promise<LedgerData> {
    const [expenses, settlements, chores] = await Promise.all([
      prisma.expense.findMany({
        where: { householdId },
        include: {
          paidBy: { select: { name: true, email: true } },
          splits: {
            include: { user: { select: { name: true, email: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.settlement.findMany({
        where: { householdId },
        include: {
          fromUser: { select: { name: true, email: true } },
          toUser: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.chore.findMany({
        where: { householdId },
        include: {
          assignedTo: { select: { name: true, email: true } },
        },
        orderBy: { nextDue: 'asc' },
      }),
    ]);

    return { expenses, settlements, chores };
  }
}
