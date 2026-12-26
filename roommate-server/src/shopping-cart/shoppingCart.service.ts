import { ShoppingCartRepo } from "@src/shopping-cart/shoppingCart.repo";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import { authorizeHouseholdMember } from "@src/common/utils/householdAuth";
import CreateCartItemRequest from "@src/shopping-cart/types/CreateCartItemRequest";
import UpdateCartItemRequest from "@src/shopping-cart/types/UpdateCartItemRequest";
import { ApiResponse } from "@src/common/utils/ApiResponse";
import { StatusCodes } from "http-status-codes";
import { householdEventHub } from "@src/events/householdEventHub";

export class ShoppingCartService {
  static async create(
    createCartItemRequest: CreateCartItemRequest,
    userId: string,
  ) {
    const auth = await authorizeHouseholdMember(
      userId,
      createCartItemRequest.householdId,
    );
    if (!auth.authorized) return auth.error;

    try {
      const cartItem = await ShoppingCartRepo.create(createCartItemRequest);
      return ApiResponse.success(
        cartItem,
        "Item added to cart",
        StatusCodes.CREATED,
      );
    } catch {
      return ApiResponse.error(
        "Failed to add item to cart",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }

  static async getCartItemsByHouseholdId(householdId: string, userId: string) {
    const auth = await authorizeHouseholdMember(userId, householdId);
    if (!auth.authorized) return auth.error;

    try {
      const cartItems =
        await ShoppingCartRepo.getCartItemsByHouseholdId(householdId);
      return ApiResponse.success(
        cartItems,
        "Cart items retrieved",
        StatusCodes.OK,
      );
    } catch {
      return ApiResponse.error(
        "Failed to get cart items",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }

  static async update(
    cartItemId: string,
    updateCartItemRequest: UpdateCartItemRequest,
    userId: string,
  ) {
    try {
      const cartItem = await ShoppingCartRepo.getById(cartItemId);
      if (!cartItem)
        return ApiResponse.error("Cart item not found", StatusCodes.NOT_FOUND);
      const auth = await authorizeHouseholdMember(userId, cartItem.householdId);
      if (!auth.authorized) return auth.error;

      const updatedCartItem = await ShoppingCartRepo.update(
        cartItemId,
        updateCartItemRequest,
      );
      return ApiResponse.success(
        updatedCartItem,
        "Cart item updated",
        StatusCodes.OK,
      );
    } catch {
      return ApiResponse.error(
        "Failed to update cart item",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }

  static async delete(cartItemId: string, userId: string) {
    try {
      const cartItem = await ShoppingCartRepo.getById(cartItemId);
      if (!cartItem)
        return ApiResponse.error("Cart item not found", StatusCodes.NOT_FOUND);
      const auth = await authorizeHouseholdMember(userId, cartItem.householdId);
      if (!auth.authorized) return auth.error;

      await ShoppingCartRepo.delete(cartItemId);
      return ApiResponse.success(
        null,
        "Item removed from cart",
        StatusCodes.OK,
      );
    } catch {
      return ApiResponse.error(
        "Failed to remove item from cart",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }

  static async checkout(
    householdId: string,
    userId: string,
    body: {
      purchasedItemIds?: string[];
      amount?: number;
      description?: string;
      splitWithMemberIds?: string[];
    },
  ) {
    if (
      !userId ||
      !(await HouseholdMemberRepo.isExistingUser(userId, householdId))
    ) {
      return ApiResponse.error(
        "You do not belong to this household",
        StatusCodes.FORBIDDEN,
      );
    }
    const { purchasedItemIds, amount, description, splitWithMemberIds } = body;
    if (
      !Array.isArray(purchasedItemIds) ||
      purchasedItemIds.length === 0 ||
      purchasedItemIds.some((id) => typeof id !== "string" || !id.trim()) ||
      new Set(purchasedItemIds).size !== purchasedItemIds.length
    ) {
      return ApiResponse.error(
        "Select at least one unique cart item",
        StatusCodes.BAD_REQUEST,
      );
    }
    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > 1000000
    ) {
      return ApiResponse.error(
        "Receipt total must be a positive amount no greater than 1,000,000",
        StatusCodes.BAD_REQUEST,
      );
    }
    const cleanDescription =
      typeof description === "string" ? description.trim() : "";
    if (!cleanDescription || cleanDescription.length > 200) {
      return ApiResponse.error(
        "A receipt description of 1–200 characters is required",
        StatusCodes.BAD_REQUEST,
      );
    }

    const members = await HouseholdMemberRepo.getByHouseholdId(householdId);
    const memberIds = new Set((members || []).map((member) => member.userId));
    const splitIds =
      splitWithMemberIds === undefined
        ? Array.from(memberIds)
        : splitWithMemberIds;
    if (
      !Array.isArray(splitIds) ||
      splitIds.length === 0 ||
      new Set(splitIds).size !== splitIds.length ||
      splitIds.some((id) => typeof id !== "string" || !memberIds.has(id))
    ) {
      return ApiResponse.error(
        "Choose valid household members for the expense split",
        StatusCodes.BAD_REQUEST,
      );
    }

    try {
      const result = await ShoppingCartRepo.checkout({
        householdId,
        userId,
        purchasedItemIds,
        amount: Math.round(amount * 100) / 100,
        description: cleanDescription,
        splitWithMemberIds: splitIds,
      });
      return ApiResponse.success(
        result,
        "Grocery checkout completed",
        StatusCodes.CREATED,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Checkout failed";
      return ApiResponse.error(message, StatusCodes.CONFLICT);
    }
  }

  static async addLowStockItems(householdId: string, userId: string) {
    const auth = await authorizeHouseholdMember(userId, householdId);
    if (!auth.authorized) return auth.error;

    try {
      const result = await ShoppingCartRepo.addLowStockItems(householdId);
      if (result.count > 0) {
        householdEventHub.publish({
          householdId,
          action: "LOW_STOCK_ITEMS_ADDED",
          payload: { actorId: userId, count: result.count },
        });
      }
      return ApiResponse.success(
        result,
        "Low stock items added to cart",
        StatusCodes.CREATED,
      );
    } catch {
      return ApiResponse.error(
        "Failed to add low stock items",
        StatusCodes.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
