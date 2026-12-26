import { describe, it, expect, beforeEach, vi } from "vitest";
import { SettlementService } from "@src/expenses/settlement.service";
import { SettlementRepo, SettlementDto } from "@src/expenses/settlement.repo";
import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import { ActivityService } from "@src/activities/activity.service";
import { ActivityType } from "@generated/prisma";
import { StatusCodes } from "http-status-codes";

vi.mock("@src/expenses/settlement.repo");
vi.mock("@src/household-members/householdMember.repo");
vi.mock("@src/activities/activity.service", () => ({
  ActivityService: {
    logActivity: vi.fn(),
  },
}));

describe("SettlementService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createSettlement", () => {
    const validSettlement: SettlementDto = {
      fromUserId: "user-from",
      toUserId: "user-to",
      householdId: "household-123",
      amount: 45.5,
    };

    it("should reject when debtor and creditor are the same user (self-settlement)", async () => {
      const result = await SettlementService.createSettlement({
        ...validSettlement,
        fromUserId: "user-same",
        toUserId: "user-same",
      });

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Cannot settle debts with yourself",
      });
      expect(SettlementRepo.create).not.toHaveBeenCalled();
    });

    it("should reject when settlement amount is zero or negative", async () => {
      const zeroResult = await SettlementService.createSettlement({
        ...validSettlement,
        amount: 0,
      });

      expect(zeroResult).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Settlement amount must be a number greater than 0",
      });

      const negativeResult = await SettlementService.createSettlement({
        ...validSettlement,
        amount: -50,
      });

      expect(negativeResult).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Settlement amount must be a number greater than 0",
      });
      expect(SettlementRepo.create).not.toHaveBeenCalled();
    });

    it("should reject when settlement amount is NaN", async () => {
      const nanResult = await SettlementService.createSettlement({
        ...validSettlement,
        amount: NaN,
      });

      expect(nanResult).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Settlement amount must be a number greater than 0",
      });
      expect(SettlementRepo.create).not.toHaveBeenCalled();
    });

    it("should reject when debtor (fromUserId) is not a member of the household", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockImplementation(
        async (userId: string, _householdId: string) => {
          if (userId === "user-from") return null;
          return { householdMemberId: "hm-to" } as any;
        },
      );

      const result = await SettlementService.createSettlement(validSettlement);

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Both users must be members of the household",
      });
      expect(SettlementRepo.create).not.toHaveBeenCalled();
    });

    it("should reject when creditor (toUserId) is not a member of the household", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockImplementation(
        async (userId: string, _householdId: string) => {
          if (userId === "user-from")
            return { householdMemberId: "hm-from" } as any;
          return null;
        },
      );

      const result = await SettlementService.createSettlement(validSettlement);

      expect(result).toMatchObject({
        status: StatusCodes.BAD_REQUEST,
        message: "Both users must be members of the household",
      });
      expect(SettlementRepo.create).not.toHaveBeenCalled();
    });

    it("should successfully record settlement when both users are members of the household", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-valid",
      } as any);

      const mockSavedSettlement = {
        settlementId: "settlement-123",
        ...validSettlement,
        createdAt: new Date(),
      };

      vi.mocked(SettlementRepo.create).mockResolvedValue(
        mockSavedSettlement as any,
      );

      const result = await SettlementService.createSettlement(validSettlement);

      expect(SettlementRepo.create).toHaveBeenCalledWith(validSettlement);
      expect(ActivityService.logActivity).toHaveBeenCalledWith(
        expect.objectContaining({
          householdId: validSettlement.householdId,
          userId: validSettlement.fromUserId,
          type: ActivityType.SETTLEMENT,
          metadata: expect.objectContaining({
            amount: validSettlement.amount,
            toUserId: validSettlement.toUserId,
            settlementId: "settlement-123",
          }),
        }),
      );
      expect(result).toMatchObject({
        status: StatusCodes.CREATED,
        message: "Settlement recorded successfully",
        data: mockSavedSettlement,
      });
    });

    it("should return CONFLICT error when repository throws an error", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-valid",
      } as any);

      vi.mocked(SettlementRepo.create).mockRejectedValue(
        new Error("Database connection lost"),
      );

      const result = await SettlementService.createSettlement(validSettlement);

      expect(result).toMatchObject({
        status: StatusCodes.CONFLICT,
        message: "Unable to create settlement",
      });
    });
  });

  describe("getSettlementsByHousehold", () => {
    it("should return settlements for a given household", async () => {
      const mockSettlements = [
        {
          settlementId: "s-1",
          householdId: "household-123",
          fromUserId: "u-1",
          toUserId: "u-2",
          amount: 25.0,
          createdAt: new Date(),
        },
      ];

      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(SettlementRepo.getByHouseholdId).mockResolvedValue(
        mockSettlements as any,
      );

      const result = await SettlementService.getSettlementsByHousehold(
        "household-123",
        "u-1",
      );

      expect(SettlementRepo.getByHouseholdId).toHaveBeenCalledWith(
        "household-123",
      );
      expect(result).toMatchObject({
        status: StatusCodes.OK,
        data: mockSettlements,
      });
    });

    it("should return INTERNAL_SERVER_ERROR when repository throws an error", async () => {
      vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
        householdMemberId: "hm-1",
      } as any);
      vi.mocked(SettlementRepo.getByHouseholdId).mockRejectedValue(
        new Error("Database failure"),
      );

      const result = await SettlementService.getSettlementsByHousehold(
        "household-123",
        "u-1",
      );

      expect(result).toMatchObject({
        status: StatusCodes.INTERNAL_SERVER_ERROR,
        message: "Unable to fetch settlements",
      });
    });
  });
});
