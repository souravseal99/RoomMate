import jwt from "jsonwebtoken";
import { JWT_SECRET } from "@common/config";

/**
 * Native EventSource cannot send an Authorization header, so the client
 * first exchanges its normal bearer token for a short-lived token scoped
 * to one household, then opens the stream with that token. The stream
 * endpoint still re-checks household membership before subscribing.
 */
export const STREAM_TOKEN_TTL_SECONDS = 60;
const STREAM_TOKEN_PURPOSE = "household-sse";

interface StreamTokenPayload {
  userId: string;
  householdId: string;
  purpose: typeof STREAM_TOKEN_PURPOSE;
}

export class HouseholdEventService {
  static createStreamToken(userId: string, householdId: string): string {
    const payload: StreamTokenPayload = {
      userId,
      householdId,
      purpose: STREAM_TOKEN_PURPOSE,
    };
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: STREAM_TOKEN_TTL_SECONDS,
    });
  }

  static verifyStreamToken(
    token: string,
    householdId: string,
  ): { userId: string } | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as StreamTokenPayload;
      if (
        decoded.purpose !== STREAM_TOKEN_PURPOSE ||
        decoded.householdId !== householdId ||
        !decoded.userId
      ) {
        return null;
      }
      return { userId: decoded.userId };
    } catch {
      return null;
    }
  }
}
