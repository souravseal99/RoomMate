import { describe, it, expect, beforeEach, vi } from "vitest";
import { StatusCodes } from "http-status-codes";
import {
  AUTHZ_ERRORS,
  authorizeHouseholdMember,
} from "@src/common/utils/householdAuth";
import { safeStringEqual } from "@src/common/utils/crypto";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";

vi.mock("@src/household-members/householdMember.repo");

describe("authorizeHouseholdMember", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fails closed with 401 when userId is empty", async () => {
    const result = await authorizeHouseholdMember("", "household-123");

    expect(result.authorized).toBe(false);
    if (!result.authorized) {
      expect(result.error).toMatchObject({
        status: StatusCodes.UNAUTHORIZED,
        message: AUTHZ_ERRORS.MISSING_USER,
      });
    }
    expect(HouseholdMemberRepo.isExistingUser).not.toHaveBeenCalled();
  });

  it("returns 403 when user does not belong to the household", async () => {
    vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);

    const result = await authorizeHouseholdMember(
      "user-outsider",
      "household-123",
    );

    expect(result.authorized).toBe(false);
    if (!result.authorized) {
      expect(result.error).toMatchObject({
        status: StatusCodes.FORBIDDEN,
        message: AUTHZ_ERRORS.NOT_HOUSEHOLD_MEMBER,
      });
    }
  });

  it("returns authorized membership when user belongs to the household", async () => {
    const membership = { householdMemberId: "hm-1", userId: "user-1" };
    vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(
      membership as any,
    );

    const result = await authorizeHouseholdMember("user-1", "household-123");

    expect(result).toEqual({ authorized: true, membership });
  });
});

describe("safeStringEqual", () => {
  it("returns true for identical strings", () => {
    expect(safeStringEqual("secret-token", "secret-token")).toBe(true);
  });

  it("returns false for different strings of same or different length", () => {
    expect(safeStringEqual("secret-token", "secret-tokeN")).toBe(false);
    expect(safeStringEqual("short", "longer-secret")).toBe(false);
  });
});
