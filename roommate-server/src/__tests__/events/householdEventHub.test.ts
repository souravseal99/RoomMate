import { describe, expect, it, vi } from "vitest";
import { HouseholdEventHub } from "@src/events/householdEventHub";

describe("HouseholdEventHub", () => {
  it("delivers events only to subscribers of the same household", () => {
    const hub = new HouseholdEventHub();
    const householdA = vi.fn();
    const householdB = vi.fn();
    hub.subscribe("household-a", householdA);
    hub.subscribe("household-b", householdB);

    const event = hub.publish({
      householdId: "household-a",
      action: "CHORE_COMPLETED",
      payload: { actorId: "user-1", choreId: "chore-1" },
    });

    expect(event.type).toBe("HOUSEHOLD_MUTATED");
    expect(event.occurredAt).toBeTruthy();
    expect(householdA).toHaveBeenCalledTimes(1);
    expect(householdA).toHaveBeenCalledWith(event);
    expect(householdB).not.toHaveBeenCalled();
  });

  it("supports multiple subscribers and cleans up on unsubscribe", () => {
    const hub = new HouseholdEventHub();
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribeFirst = hub.subscribe("household-a", first);
    hub.subscribe("household-a", second);

    expect(hub.subscriberCount("household-a")).toBe(2);
    unsubscribeFirst();
    expect(hub.subscriberCount("household-a")).toBe(1);

    hub.publish({
      householdId: "household-a",
      action: "EXPENSE_CREATED",
      payload: { expenseId: "expense-1" },
    });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("does not let a failing listener break other subscribers", () => {
    const hub = new HouseholdEventHub();
    const healthy = vi.fn();
    hub.subscribe("household-a", () => {
      throw new Error("listener failed");
    });
    hub.subscribe("household-a", healthy);

    expect(() =>
      hub.publish({
        householdId: "household-a",
        action: "REACTION_TOGGLED",
        payload: { activityId: "activity-1" },
      }),
    ).not.toThrow();
    expect(healthy).toHaveBeenCalledTimes(1);
  });
});
