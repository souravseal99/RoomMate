import prisma from "@src/common/utils/prisma";
import { ActivityType } from "@generated/prisma";
import CreateCartItemRequest from "@src/shopping-cart/types/CreateCartItemRequest";
import UpdateCartItemRequest from "@src/shopping-cart/types/UpdateCartItemRequest";

export interface CheckoutCartInput {
  householdId: string;
  userId: string;
  purchasedItemIds: string[];
  amount: number;
  description: string;
  splitWithMemberIds: string[];
}

export class ShoppingCartRepo {
  static async create(createCartItemRequest: CreateCartItemRequest) {
    return await prisma.shoppingCart.create({
      data: {
        itemName: createCartItemRequest.itemName,
        quantity: createCartItemRequest.quantity,
        householdId: createCartItemRequest.householdId,
      },
    });
  }

  static async getById(cartItemId: string) {
    return await prisma.shoppingCart.findUnique({
      where: { shoppingCartId: cartItemId },
    });
  }

  static async getCartItemsByHouseholdId(householdId: string) {
    return await prisma.shoppingCart.findMany({
      where: { householdId },
      orderBy: { createdAt: "desc" },
    });
  }

  static async update(
    cartItemId: string,
    updateCartItemRequest: UpdateCartItemRequest,
  ) {
    return await prisma.shoppingCart.update({
      where: { shoppingCartId: cartItemId },
      data: { quantity: updateCartItemRequest.quantity },
    });
  }

  static async delete(cartItemId: string) {
    return await prisma.shoppingCart.delete({
      where: { shoppingCartId: cartItemId },
    });
  }

  static async checkout(input: CheckoutCartInput) {
    return prisma.$transaction(async (tx) => {
      const cartItems = await tx.shoppingCart.findMany({
        where: {
          householdId: input.householdId,
          shoppingCartId: { in: input.purchasedItemIds },
        },
      });

      if (cartItems.length !== input.purchasedItemIds.length) {
        throw new Error(
          "One or more selected cart items were not found in this household",
        );
      }

      const inventory = await tx.inventoryItem.findMany({
        where: { householdId: input.householdId },
      });

      let restockedCount = 0;
      for (const cartItem of cartItems) {
        const match = inventory.find(
          (item) =>
            item.name.trim().toLocaleLowerCase() ===
            cartItem.itemName.trim().toLocaleLowerCase(),
        );
        if (match) {
          await tx.inventoryItem.update({
            where: { inventoryItemId: match.inventoryItemId },
            data: {
              quantity: { increment: cartItem.quantity },
              lastUpdated: new Date(),
            },
          });
          restockedCount += 1;
        }
      }

      const expense = await tx.expense.create({
        data: {
          householdId: input.householdId,
          paidById: input.userId,
          amount: input.amount,
          description: input.description,
        },
      });

      const totalCents = Math.round(input.amount * 100);
      const baseShare = Math.floor(
        totalCents / input.splitWithMemberIds.length,
      );
      let remainder = totalCents - baseShare * input.splitWithMemberIds.length;
      await tx.expenseSplit.createMany({
        data: input.splitWithMemberIds.map((userId) => {
          const shareCents = baseShare + (remainder-- > 0 ? 1 : 0);
          return {
            expenseId: expense.expenseId,
            userId,
            shareAmount: shareCents / 100,
          };
        }),
      });

      await tx.shoppingCart.deleteMany({
        where: {
          householdId: input.householdId,
          shoppingCartId: { in: input.purchasedItemIds },
        },
      });

      await tx.activity.create({
        data: {
          householdId: input.householdId,
          userId: input.userId,
          type: ActivityType.EXPENSE,
          title: `completed a grocery run and logged $${input.amount.toFixed(2)}`,
          description: `${cartItems.length} purchased item(s): ${cartItems.map((item) => item.itemName).join(", ")}`,
          metadata: {
            category: "GROCERIES",
            amount: input.amount,
            expenseId: expense.expenseId,
            itemCount: cartItems.length,
            restockedCount,
          },
        },
      });

      return { expense, purchasedCount: cartItems.length, restockedCount };
    });
  }

  static async addLowStockItems(householdId: string) {
    const allItems = await prisma.inventoryItem.findMany({
      where: { householdId },
    });
    const lowStockItems = allItems.filter(
      (item) => item.quantity === 0 || item.quantity < item.lowThreshold,
    );
    const cartItems = lowStockItems.map((item) => ({
      itemName: item.name,
      quantity: Math.max(1, item.lowThreshold - item.quantity),
      householdId,
    }));
    if (cartItems.length === 0) return { count: 0 };
    return await prisma.shoppingCart.createMany({
      data: cartItems,
      skipDuplicates: true,
    });
  }
}
