import { Request, Response } from "express";
import { InventoryService } from "@src/inventory/inventory.service";
import CreateItemRequest from "@src/inventory/types/CreateItemRequest";
import UpdateItemRequest from "@src/inventory/types/UpdateItemRequest";
import { getUserFromRequestBody } from "@common/utils/utils";

export class InventoryController {
  static async create(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { name, quantity, lowThreshold, householdId } = request.body;

    const createItemPayload: CreateItemRequest = {
      name,
      quantity,
      lowThreshold,
      householdId,
    };

    const { status, message, data } = await InventoryService.createItem(
      createItemPayload,
      userId,
    );

    return response.status(status).json({
      message: message,
      data: data,
    });
  }

  static async getItems(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { householdId } = request.params as { householdId: string };

    const { status, message, data } = await InventoryService.getItems(
      householdId,
      userId,
    );

    return response.status(status).json({
      message: message,
      data: data,
    });
  }

  static async update(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { itemId } = request.params as { itemId: string };
    const { name, quantity, lowThreshold } = request.body;

    const updateItemPayload: UpdateItemRequest = {
      name,
      quantity,
      lowThreshold,
    };

    const { status, message, data } = await InventoryService.update(
      itemId,
      updateItemPayload,
      userId,
    );

    return response.status(status).json({
      message: message,
      data: data,
    });
  }

  static async delete(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { itemId } = request.params as { itemId: string };

    const { status, message, data } = await InventoryService.delete(
      itemId,
      userId,
    );

    return response.status(status).json({
      message: message,
      data: data,
    });
  }
}
