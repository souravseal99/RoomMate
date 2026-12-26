import { describe, it, expect } from "vitest";
import {
  advanceDueDate,
  computeCompletionTransition,
  isRecurringFrequency,
  resolveNextAssignee,
  stepDueDate,
} from "@src/chore/rolloverPolicy";

describe("rolloverPolicy", () => {
  describe("isRecurringFrequency", () => {
    it("recognizes recurring frequencies case-insensitively", () => {
      expect(isRecurringFrequency("daily")).toBe(true);
      expect(isRecurringFrequency("WEEKLY")).toBe(true);
      expect(isRecurringFrequency(" twice-weekly ")).toBe(true);
      expect(isRecurringFrequency("bi-weekly")).toBe(true);
      expect(isRecurringFrequency("Monthly")).toBe(true);
    });

    it("returns false for once or empty/unknown frequencies", () => {
      expect(isRecurringFrequency("once")).toBe(false);
      expect(isRecurringFrequency("")).toBe(false);
      expect(isRecurringFrequency(null)).toBe(false);
      expect(isRecurringFrequency("yearly")).toBe(false);
    });
  });

  describe("stepDueDate", () => {
    it("advances daily, twice-weekly, weekly, and bi-weekly cycles", () => {
      const base = new Date("2026-12-01T10:00:00.000Z");
      expect(stepDueDate(base, "daily").toISOString()).toBe(
        "2026-12-02T10:00:00.000Z",
      );
      expect(stepDueDate(base, "twice-weekly").toISOString()).toBe(
        "2026-12-04T10:00:00.000Z",
      );
      expect(stepDueDate(base, "weekly").toISOString()).toBe(
        "2026-12-08T10:00:00.000Z",
      );
      expect(stepDueDate(base, "bi-weekly").toISOString()).toBe(
        "2026-12-15T10:00:00.000Z",
      );
    });

    it("clamps monthly advancement on month-end dates (non-leap and leap years)", () => {
      const nonLeap = new Date(2026, 0, 31, 10, 0, 0);
      const nonLeapNext = stepDueDate(nonLeap, "monthly");
      expect(nonLeapNext.getFullYear()).toBe(2026);
      expect(nonLeapNext.getMonth()).toBe(1);
      expect(nonLeapNext.getDate()).toBe(28);

      const leap = new Date(2024, 0, 31, 10, 0, 0);
      const leapNext = stepDueDate(leap, "monthly");
      expect(leapNext.getFullYear()).toBe(2024);
      expect(leapNext.getMonth()).toBe(1);
      expect(leapNext.getDate()).toBe(29);
    });
  });

  describe("advanceDueDate", () => {
    it("catches up severely overdue chores so nextDue lands strictly after now", () => {
      const overdue = new Date("2026-11-01T10:00:00.000Z");
      const now = new Date("2026-12-01T10:00:00.000Z");
      const next = advanceDueDate(overdue, "weekly", now);

      expect(next.getTime()).toBeGreaterThan(now.getTime());
    });
  });

  describe("resolveNextAssignee", () => {
    it("handles empty, single, and round-robin multi-member lists", () => {
      expect(resolveNextAssignee("u1", [])).toBe("u1");
      expect(resolveNextAssignee("u1", [{ userId: "u1" }])).toBe("u1");

      const members = [{ userId: "u2" }, { userId: "u1" }, { userId: "u3" }];
      expect(resolveNextAssignee("u1", members)).toBe("u2");
      expect(resolveNextAssignee("u3", members)).toBe("u1");
      expect(resolveNextAssignee(null, members)).toBe("u1");
    });
  });

  describe("computeCompletionTransition", () => {
    it("rolls over recurring chores while preserving completedAt", () => {
      const now = new Date("2026-12-25T10:00:00.000Z");
      const due = new Date("2026-12-25T09:00:00.000Z");
      const result = computeCompletionTransition(
        { frequency: "weekly", nextDue: due },
        true,
        now,
      );

      expect(result.kind).toBe("rollover");
      expect(result.completed).toBe(false);
      expect(result.completedAt).toEqual(now);
      expect(result.rolledOver).toBe(true);
      if (result.kind === "rollover") {
        expect(result.previousDue).toEqual(due);
        expect(result.nextDue.getTime()).toBeGreaterThan(now.getTime());
      }
    });

    it("permanently completes one-off chores", () => {
      const now = new Date("2026-12-25T10:00:00.000Z");
      const result = computeCompletionTransition(
        { frequency: "once", nextDue: now },
        true,
        now,
      );

      expect(result).toEqual({
        kind: "complete-once",
        completed: true,
        completedAt: now,
        rolledOver: false,
      });
    });

    it("reopens when completed is false", () => {
      const now = new Date("2026-12-25T10:00:00.000Z");
      const result = computeCompletionTransition(
        { frequency: "weekly", nextDue: now },
        false,
        now,
      );

      expect(result).toEqual({
        kind: "reopen",
        completed: false,
        completedAt: null,
        rolledOver: false,
      });
    });
  });
});
