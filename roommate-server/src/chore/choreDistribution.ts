import { calculateChoreKarma } from "@src/chore/utils";

interface PendingChore {
  choreId: string;
  assignedToId: string | null;
  priority: string | null;
  frequency: string;
}

export interface ChoreAssignment {
  choreId: string;
  assignedToId: string;
}

/**
 * Shares a departing member's pending chores among the remaining members.
 *
 * Each chore goes to whoever currently has the least pending karma. Heaviest
 * chores are placed first, which keeps the final loads closer together.
 */
export function distributeChores(
  departingUserId: string,
  remainingUserIds: string[],
  pendingChores: PendingChore[],
): ChoreAssignment[] {
  if (remainingUserIds.length === 0) return [];

  const karmaOf = (chore: PendingChore) =>
    calculateChoreKarma(chore.priority, chore.frequency);

  const loads = new Map(remainingUserIds.map((userId) => [userId, 0]));
  pendingChores.forEach((chore) => {
    const load = chore.assignedToId && loads.get(chore.assignedToId);
    if (typeof load === "number") {
      loads.set(chore.assignedToId!, load + karmaOf(chore));
    }
  });

  return pendingChores
    .filter((chore) => chore.assignedToId === departingUserId)
    .sort((a, b) => karmaOf(b) - karmaOf(a))
    .map((chore) => {
      const [assignedToId, load] = [...loads].reduce((least, current) =>
        current[1] < least[1] ? current : least,
      );
      loads.set(assignedToId, load + karmaOf(chore));
      return { choreId: chore.choreId, assignedToId };
    });
}
