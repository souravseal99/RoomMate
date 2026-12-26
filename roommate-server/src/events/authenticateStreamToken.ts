import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ApiResponse } from "@common/utils/ApiResponse";
import { HouseholdEventService } from "@src/events/householdEvent.service";

/**
 * Authenticates GET /events/stream/:householdId using the short-lived,
 * household-scoped stream token. Membership is checked separately by
 * authorizeHousehold, which runs after this middleware.
 */
export default function authenticateStreamToken(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const householdId = Array.isArray(req.params.householdId)
    ? req.params.householdId[0]
    : req.params.householdId;
  const token =
    typeof req.query.token === "string" ? req.query.token : undefined;

  if (!householdId || !token) {
    const { status, message } = ApiResponse.error(
      "Stream token not found",
      StatusCodes.UNAUTHORIZED,
    );
    return res.status(status).json({ message });
  }

  const verified = HouseholdEventService.verifyStreamToken(token, householdId);
  if (!verified) {
    const { status, message } = ApiResponse.error(
      "Invalid or expired stream token",
      StatusCodes.UNAUTHORIZED,
    );
    return res.status(status).json({ message });
  }

  req.user = { userId: verified.userId };
  return next();
}
