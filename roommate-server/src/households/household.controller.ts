import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { getUserFromRequestBody } from '@common/utils/utils';
import { HouseholdService } from '@src/households/household.service';
import type { LedgerExportCsvResult } from '@src/households/household.types';

function resolveHouseholdId(request: Request): string {
  return (request.params.householdId ||
    request.body?.householdId ||
    request.query?.householdId) as string;
}

export class HouseholdController {
  static async create(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { name, settings } = request.body;

    const { status, data, message } = await HouseholdService.create(userId, name, settings);
    return response.status(status).json({ message, data });
  }

  static async update(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { householdId, name, settings } = request.body;

    const { status, data, message } = await HouseholdService.update(userId, householdId, {
      name,
      settings,
    });
    return response.status(status).json({ message, data });
  }

  static async join(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { inviteCode } = request.params as { inviteCode: string };

    const { status, data, message } = await HouseholdService.join(inviteCode, userId);
    return response.status(status).json({ message, data });
  }

  static async rotateInviteCode(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const householdId = resolveHouseholdId(request);

    const { status, data, message } = await HouseholdService.rotateInviteCode(householdId, userId);
    return response.status(status).json({ message, data });
  }

  static async delete(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const { householdId } = request.body;

    const { status, data, message } = await HouseholdService.delete(householdId, userId);
    return response.status(status).json({ message, data });
  }

  static async getHouseholdsByUser(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);

    const { status, data, message } = await HouseholdService.getHouseholdsByUser(userId);
    return response.status(status).json({ message, data });
  }

  static async getKitchenTable(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const householdId = resolveHouseholdId(request);

    const { status, data, message } = await HouseholdService.getKitchenTable(householdId, userId);
    return response.status(status).json({ message, data });
  }

  static async broadcastKitchenTable(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const householdId = resolveHouseholdId(request);
    const { mode, payload, dishName, servingTime, extraPlates } = request.body;

    const { status, data, message } = await HouseholdService.broadcastKitchenTable(
      householdId,
      userId,
      { mode, payload, dishName, servingTime, extraPlates }
    );
    return response.status(status).json({ message, data });
  }

  static async toggleKitchenTableRsvp(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const householdId = resolveHouseholdId(request);
    const { attending, note } = request.body;

    const { status, data, message } = await HouseholdService.toggleKitchenTableRsvp(
      householdId,
      userId,
      attending,
      note
    );
    return response.status(status).json({ message, data });
  }

  static async acknowledgeNotice(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const householdId = resolveHouseholdId(request);

    const { status, data, message } = await HouseholdService.acknowledgeNotice(householdId, userId);
    return response.status(status).json({ message, data });
  }

  static async replyQna(request: Request, response: Response) {
    const { userId } = getUserFromRequestBody(request);
    const householdId = resolveHouseholdId(request);
    const { text } = request.body;

    const { status, data, message } = await HouseholdService.replyQna(householdId, userId, text);
    return response.status(status).json({ message, data });
  }

  static async exportLedger(request: Request, response: Response) {
    const householdId = resolveHouseholdId(request);
    const format = (request.query.format as string) || 'json';

    const { status, data, message } = await HouseholdService.exportLedger(householdId, format);
    const csvPayload = data as LedgerExportCsvResult | undefined;

    if (format.toLowerCase() === 'csv' && status === StatusCodes.OK && csvPayload?.csv) {
      response.setHeader('Content-Type', 'text/csv');
      response.setHeader(
        'Content-Disposition',
        `attachment; filename="${csvPayload.filename || 'ledger.csv'}"`
      );
      return response.status(status).send(csvPayload.csv);
    }

    return response.status(status).json({ message, data });
  }
}
