import { Request, Response } from "express";
import { ShoppingCartService } from "@src/shopping-cart/shoppingCart.service";
import CreateCartItemRequest from "@src/shopping-cart/types/CreateCartItemRequest";
import UpdateCartItemRequest from "@src/shopping-cart/types/UpdateCartItemRequest";
import { getUserFromRequestBody } from "@common/utils/utils";

export class ShoppingCartController {
  static async create(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { itemName, quantity, householdId } = request.body;
    const createCartItemPayload: CreateCartItemRequest = {
      itemName,
      quantity,
      householdId,
    };
    const { status, message, data } = await ShoppingCartService.create(
      createCartItemPayload,
      userId,
    );
    return response.status(status).json({ message, data });
  }

  static async getCartItemsByHouseholdId(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { householdId } = request.params as { householdId: string };
    const { status, message, data } =
      await ShoppingCartService.getCartItemsByHouseholdId(householdId, userId);
    return response.status(status).json({ message, data });
  }

  static async update(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { cartItemId } = request.params as { cartItemId: string };
    const { quantity } = request.body;
    const updateCartItemPayload: UpdateCartItemRequest = { quantity };
    const { status, message, data } = await ShoppingCartService.update(
      cartItemId,
      updateCartItemPayload,
      userId,
    );
    return response.status(status).json({ message, data });
  }

  static async delete(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { cartItemId } = request.params as { cartItemId: string };
    const { status, message, data } = await ShoppingCartService.delete(
      cartItemId,
      userId,
    );
    return response.status(status).json({ message, data });
  }

  static async addLowStockItems(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { householdId } = request.params as { householdId: string };
    const { status, message, data } =
      await ShoppingCartService.addLowStockItems(householdId, userId);
    return response.status(status).json({ message, data });
  }

  static async checkout(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { householdId } = request.params as { householdId: string };
    const { status, message, data } = await ShoppingCartService.checkout(
      householdId,
      userId,
      request.body,
    );
    return response.status(status).json({ message, data });
  }
}
