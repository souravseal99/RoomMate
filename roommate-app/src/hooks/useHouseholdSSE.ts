import { useEffect } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SERVER_BASE_URL } from '@/api/config';
import { eventsApi } from '@/api/eventsApi';
import { expenseKeys } from '@/hooks/queries/useExpenseQueries';
import { inventoryKeys } from '@/hooks/queries/useInventoryQueries';
import { shoppingCartKeys } from '@/hooks/queries/useShoppingCartQueries';
import { getCurrentUserId } from '@/utils/jwt';

export type HouseholdSseAction =
  | 'EXPENSE_CREATED'
  | 'CHORE_COMPLETED'
  | 'CHORE_UPDATED'
  | 'LOW_STOCK_ITEMS_ADDED'
  | 'REACTION_TOGGLED';

export interface HouseholdSseEvent {
  type: 'HOUSEHOLD_MUTATED';
  householdId: string;
  action: HouseholdSseAction;
  payload: {
    actorId?: string;
    expenseId?: string;
    choreId?: string;
    activityId?: string;
    description?: string;
    emoji?: string;
    count?: number;
  };
  occurredAt: string;
}

const MAX_RECONNECT_DELAY_MS = 30_000;
const BASE_RECONNECT_DELAY_MS = 1_000;

export function invalidateForHouseholdEvent(
  queryClient: QueryClient,
  event: HouseholdSseEvent
): void {
  const { householdId } = event;
  queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  queryClient.invalidateQueries({ queryKey: ['activities', householdId] });

  switch (event.action) {
    case 'EXPENSE_CREATED':
      queryClient.invalidateQueries({ queryKey: expenseKeys.byHousehold(householdId) });
      queryClient.invalidateQueries({ queryKey: expenseKeys.balances(householdId) });
      queryClient.invalidateQueries({ queryKey: expenseKeys.settlements(householdId) });
      break;
    case 'CHORE_COMPLETED':
    case 'CHORE_UPDATED':
      queryClient.invalidateQueries({ queryKey: ['chores', householdId] });
      queryClient.invalidateQueries({ queryKey: ['chores', 'punchcard', householdId] });
      break;
    case 'LOW_STOCK_ITEMS_ADDED':
      queryClient.invalidateQueries({ queryKey: shoppingCartKeys.list(householdId) });
      queryClient.invalidateQueries({ queryKey: inventoryKeys.list(householdId) });
      break;
    case 'REACTION_TOGGLED':
      break;
  }
}

function toastForHouseholdEvent(event: HouseholdSseEvent): void {
  if (event.payload.actorId && event.payload.actorId === getCurrentUserId()) {
    return;
  }

  switch (event.action) {
    case 'EXPENSE_CREATED':
      toast('A roommate logged an expense', {
        description: event.payload.description,
      });
      break;
    case 'CHORE_COMPLETED':
      toast('A chore was stamped', {
        description: event.payload.description,
      });
      break;
    case 'LOW_STOCK_ITEMS_ADDED':
      toast('Low-stock items were added to the shopping list');
      break;
    case 'REACTION_TOGGLED':
      toast('A roommate reacted to an activity');
      break;
    case 'CHORE_UPDATED':
      break;
  }
}

/**
 * Cross-device live updates for the active household.
 *
 * Native EventSource cannot send an Authorization header, so each
 * connection (including every reconnect) first fetches a short-lived,
 * household-scoped stream token with the normal bearer token, then opens
 * GET /events/stream/:householdId with it. Reconnects use exponential
 * backoff with jitter and stop when the household changes or the
 * component unmounts (logout removes the authenticated layout).
 */
export function useHouseholdSSE(activeHouseholdId?: string | null): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!activeHouseholdId || typeof EventSource === 'undefined') {
      return;
    }

    let cancelled = false;
    let source: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const scheduleReconnect = () => {
      if (cancelled) return;
      const backoff = Math.min(BASE_RECONNECT_DELAY_MS * 2 ** attempt, MAX_RECONNECT_DELAY_MS);
      attempt += 1;
      const jitter = Math.random() * 500;
      reconnectTimer = setTimeout(() => {
        void connect();
      }, backoff + jitter);
    };

    const connect = async () => {
      try {
        const { streamToken } = await eventsApi.getStreamToken(activeHouseholdId);
        if (cancelled) return;

        const url =
          `${SERVER_BASE_URL}/events/stream/${encodeURIComponent(activeHouseholdId)}` +
          `?token=${encodeURIComponent(streamToken)}`;
        source = new EventSource(url);

        source.addEventListener('connected', () => {
          attempt = 0;
        });

        source.addEventListener('household-mutated', (message) => {
          try {
            const event = JSON.parse((message as MessageEvent<string>).data) as HouseholdSseEvent;
            if (event.type !== 'HOUSEHOLD_MUTATED') return;
            if (event.householdId !== activeHouseholdId) return;
            invalidateForHouseholdEvent(queryClient, event);
            toastForHouseholdEvent(event);
          } catch {
            // Ignore malformed events; the next mutation will resync.
          }
        });

        source.onerror = () => {
          source?.close();
          source = null;
          scheduleReconnect();
        };
      } catch (error) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403) {
          return;
        }
        scheduleReconnect();
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      source?.close();
      source = null;
    };
  }, [activeHouseholdId, queryClient]);
}
