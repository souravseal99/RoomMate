import { describe, expect, it, vi } from "vitest";
import prisma from "@common/utils/prisma";
import { ActivityRepo } from "@src/activities/activity.repo";

vi.mock("@common/utils/prisma", () => ({
  default: {
    activity: {
      findFirst: vi.fn(),
    },
  },
}));

describe("ActivityRepo.findVisibleActivity", () => {
  it("limits the lookup to the household and the intended recipient", async () => {
    await ActivityRepo.findVisibleActivity("h-1", "act-1", "u-1");

    expect(prisma.activity.findFirst).toHaveBeenCalledWith({
      where: {
        activityId: "act-1",
        householdId: "h-1",
        OR: [{ targetUserId: null }, { targetUserId: "u-1" }],
      },
      select: { activityId: true },
    });
  });
});
