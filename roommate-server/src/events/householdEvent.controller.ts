import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ApiResponse } from "@common/utils/ApiResponse";
import { householdEventHub } from "@src/events/householdEventHub";
import {
  HouseholdEventService,
  STREAM_TOKEN_TTL_SECONDS,
} from "@src/events/householdEvent.service";

export const SSE_HEARTBEAT_MS = 25_000;

function householdIdFrom(req: Request): string | undefined {
  return Array.isArray(req.params.householdId)
    ? req.params.householdId[0]
    : req.params.householdId;
}

export class HouseholdEventController {
  /**
   * GET /events/token/:householdId
   * Requires the normal bearer token and household membership.
   */
  static createStreamToken(req: Request, res: Response) {
    const userId = req.user?.userId;
    const householdId = householdIdFrom(req);

    if (!userId) {
      const { status, message } = ApiResponse.error(
        "Authentication required",
        StatusCodes.UNAUTHORIZED,
      );
      return res.status(status).json({ message });
    }
    if (!householdId) {
      const { status, message } = ApiResponse.error(
        "Household ID is required",
        StatusCodes.BAD_REQUEST,
      );
      return res.status(status).json({ message });
    }

    const streamToken = HouseholdEventService.createStreamToken(
      userId,
      householdId,
    );
    return res.status(StatusCodes.OK).json({
      message: "Stream token created",
      data: { streamToken, expiresInSeconds: STREAM_TOKEN_TTL_SECONDS },
    });
  }

  /**
   * GET /events/stream/:householdId?token=<stream token>
   * Long-lived Server-Sent Events stream for one household.
   */
  static stream(req: Request, res: Response) {
    const householdId = householdIdFrom(req);
    if (!householdId) {
      const { status, message } = ApiResponse.error(
        "Household ID is required",
        StatusCodes.BAD_REQUEST,
      );
      return res.status(status).json({ message });
    }

    res.writeHead(StatusCodes.OK, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${JSON.stringify({ householdId })}\n\n`);

    const unsubscribe = householdEventHub.subscribe(householdId, (event) => {
      if (res.writableEnded) return;
      res.write(`event: household-mutated\ndata: ${JSON.stringify(event)}\n\n`);
    });

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(": heartbeat\n\n");
      }
    }, SSE_HEARTBEAT_MS);
    heartbeat.unref?.();

    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      clearInterval(heartbeat);
      unsubscribe();
    };

    req.on("close", cleanup);
    res.on("close", cleanup);
    return undefined;
  }
}
