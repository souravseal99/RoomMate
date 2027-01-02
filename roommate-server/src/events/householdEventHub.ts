import { createModuleLogger } from '@common/utils/logger';

const logger = createModuleLogger('events');

export type HouseholdEventAction =
  | 'EXPENSE_CREATED'
  | 'CHORE_COMPLETED'
  | 'CHORE_UPDATED'
  | 'LOW_STOCK_ITEMS_ADDED'
  | 'REACTION_TOGGLED';

export interface HouseholdEventPayload {
  actorId?: string;
  expenseId?: string;
  choreId?: string;
  activityId?: string;
  description?: string;
  emoji?: string;
  count?: number;
}

export interface HouseholdMutatedEvent {
  type: 'HOUSEHOLD_MUTATED';
  householdId: string;
  action: HouseholdEventAction;
  payload: HouseholdEventPayload;
  occurredAt: string;
}

export type HouseholdEventListener = (event: HouseholdMutatedEvent) => void;

/**
 * In-memory, household-scoped event hub for Server-Sent Events.
 *
 * Scope note: subscribers live in this process only, which matches the
 * current single-instance deployment. If the server is ever scaled to
 * multiple instances, publish/subscribe can move behind Redis Pub/Sub
 * without changing the event shape or the SSE endpoint.
 */
export class HouseholdEventHub {
  private listenersByHousehold = new Map<string, Set<HouseholdEventListener>>();

  subscribe(householdId: string, listener: HouseholdEventListener): () => void {
    let listeners = this.listenersByHousehold.get(householdId);
    if (!listeners) {
      listeners = new Set();
      this.listenersByHousehold.set(householdId, listeners);
    }
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.listenersByHousehold.delete(householdId);
      }
    };
  }

  publish(event: Omit<HouseholdMutatedEvent, 'type' | 'occurredAt'>): HouseholdMutatedEvent {
    const fullEvent: HouseholdMutatedEvent = {
      type: 'HOUSEHOLD_MUTATED',
      occurredAt: new Date().toISOString(),
      ...event,
    };

    const listeners = this.listenersByHousehold.get(event.householdId);
    if (listeners) {
      for (const listener of [...listeners]) {
        try {
          listener(fullEvent);
        } catch (error) {
          logger.error({ err: error }, 'Household event listener failed');
        }
      }
    }

    return fullEvent;
  }

  subscriberCount(householdId: string): number {
    return this.listenersByHousehold.get(householdId)?.size ?? 0;
  }

  clear(): void {
    this.listenersByHousehold.clear();
  }
}

export const householdEventHub = new HouseholdEventHub();
