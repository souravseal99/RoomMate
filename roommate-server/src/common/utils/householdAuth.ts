import { StatusCodes } from "http-status-codes";
import { HouseholdMember } from "@generated/prisma";
import { ApiResponse } from "@src/common/utils/ApiResponse";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";

export const AUTHZ_ERRORS = {
  MISSING_USER: "Authentication required",
  NOT_HOUSEHOLD_MEMBER: "You do not belong to this household",
} as const;

export type HouseholdAuthResult =
  | { authorized: true; membership: HouseholdMember }
  | { authorized: false; error: ApiResponse };

/**
 * Verifies that an authenticated caller belongs to the target household.
 * Fails closed when `userId` is empty or missing.
 */
export async function authorizeHouseholdMember(
  userId: string,
  householdId: string,
): Promise<HouseholdAuthResult> {
  if (!userId || !userId.trim()) {
    return {
      authorized: false,
      error: ApiResponse.error(
        AUTHZ_ERRORS.MISSING_USER,
        StatusCodes.UNAUTHORIZED,
      ),
    };
  }

  const membership = await HouseholdMemberRepo.isExistingUser(
    userId,
    householdId,
  );
  if (!membership) {
    return {
      authorized: false,
      error: ApiResponse.error(
        AUTHZ_ERRORS.NOT_HOUSEHOLD_MEMBER,
        StatusCodes.FORBIDDEN,
      ),
    };
  }

  return { authorized: true, membership };
}
