import { describe, it, expect } from "vitest";
import { distributeChores } from "@src/chore/choreDistribution";

// Daily chores have a 1.0 multiplier: HIGH = 25, MEDIUM = 15, LOW = 10 karma
const chore = (
  choreId: string,
  assignedToId: string | null,
  priority: string,
) => ({ choreId, assignedToId, priority, frequency: "daily" });

describe("distributeChores", () => {
  it("should give a chore to the member with the least pending karma", () => {
    const result = distributeChores(
      "bob",
      ["alice", "carol"],
      [
        chore("a1", "alice", "HIGH"),
        chore("c1", "carol", "LOW"),
        chore("b1", "bob", "MEDIUM"),
      ],
    );

    expect(result).toEqual([{ choreId: "b1", assignedToId: "carol" }]);
  });

  it("should update loads as it goes and place heavy chores first", () => {
    const result = distributeChores(
      "bob",
      ["alice", "carol"],
      [
        chore("low", "bob", "LOW"),
        chore("medium", "bob", "MEDIUM"),
        chore("high", "bob", "HIGH"),
      ],
    );

    // alice: 25, carol: 15 + 10
    expect(result).toEqual([
      { choreId: "high", assignedToId: "alice" },
      { choreId: "medium", assignedToId: "carol" },
      { choreId: "low", assignedToId: "carol" },
    ]);
  });

  it("should leave unassigned and other members' chores alone", () => {
    const result = distributeChores(
      "bob",
      ["alice"],
      [chore("a1", "alice", "LOW"), chore("u1", null, "LOW")],
    );

    expect(result).toEqual([]);
  });

  it("should assign nothing when nobody remains", () => {
    expect(distributeChores("bob", [], [chore("b1", "bob", "LOW")])).toEqual(
      [],
    );
  });
});
