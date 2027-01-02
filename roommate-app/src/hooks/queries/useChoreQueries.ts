import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { choreApi } from '@/api/choreApi';
import { buildNudgeCooldownToastMessage } from '@/utils/nudgeCooldown';
import { eventBus } from '@/lib/eventBus';
import { APP_EVENTS } from '@/types/eventTypes';
import type { ChoreItem, DutyPunchcardData } from '@/types/choreTypes';

export function useHouseholdChoresQuery(householdId?: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = eventBus.subscribe((event) => {
      if (
        event.type === APP_EVENTS.HOUSEHOLD_MUTATED ||
        event.type === APP_EVENTS.HOUSEHOLD_SWITCHED
      ) {
        queryClient.invalidateQueries({ queryKey: ['chores', householdId] });
        queryClient.invalidateQueries({ queryKey: ['chores', 'punchcard', householdId] });
      }
    });
    return () => unsubscribe();
  }, [householdId, queryClient]);

  return useQuery<ChoreItem[]>({
    queryKey: ['chores', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      const data = await choreApi.getChoresByHousehold(householdId);
      return (data || []).map((chore: any) => ({
        ...chore,
        assignedToName: chore.assignedTo?.name || '',
        priority: chore.priority || 'MEDIUM',
        notes: chore.notes || '',
      }));
    },
    enabled: !!householdId,
    staleTime: 1000 * 30, // 30s
  });
}

export function useDutyPunchcardQuery(householdId?: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = eventBus.subscribe((event) => {
      if (
        event.type === APP_EVENTS.HOUSEHOLD_MUTATED ||
        event.type === APP_EVENTS.HOUSEHOLD_SWITCHED
      ) {
        queryClient.invalidateQueries({ queryKey: ['chores', 'punchcard', householdId] });
      }
    });
    return () => unsubscribe();
  }, [householdId, queryClient]);

  return useQuery<DutyPunchcardData>({
    queryKey: ['chores', 'punchcard', householdId],
    queryFn: async () => {
      if (!householdId) throw new Error('No active household ID');
      return await choreApi.getPunchcardMetrics(householdId);
    },
    enabled: !!householdId,
    staleTime: 1000 * 30, // 30s
  });
}

export function useNudgeChoreMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ choreId }: { choreId: string; householdId?: string; targetName?: string }) =>
      choreApi.nudgeChore(choreId),
    onSuccess: (_, variables) => {
      if (variables.householdId) {
        queryClient.invalidateQueries({ queryKey: ['chores', 'punchcard', variables.householdId] });
      }
      toast.success(
        `Nudge sent${variables.targetName ? ` to ${variables.targetName}` : ''} (1 nudge/day limit)`
      );
    },
    onError: (err: any, variables) => {
      if (err?.response?.status === 429) {
        const data = err?.response?.data?.data;
        toast.info(
          buildNudgeCooldownToastMessage(
            variables.targetName || 'this flatmate',
            data?.nextAllowedAt,
            data?.lastNudgedAt
          )
        );
        return;
      }
      toast.error(err?.response?.data?.message || 'Could not send nudge');
    },
  });
}

export function useCreateChoreMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newChore: Partial<ChoreItem>) => choreApi.createChore(newChore),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chores', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['chores', 'punchcard', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', variables.householdId] });
      eventBus.publish({
        type: APP_EVENTS.HOUSEHOLD_MUTATED,
        payload: { householdId: variables.householdId },
      });
    },
  });
}

export function useToggleChoreMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      choreId,
      updates,
    }: {
      choreId: string;
      householdId: string;
      updates: Partial<ChoreItem>;
    }) => choreApi.updateChore(choreId, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chores', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['chores', 'punchcard', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['activities', variables.householdId] });
      eventBus.publish({
        type: APP_EVENTS.HOUSEHOLD_MUTATED,
        payload: { householdId: variables.householdId },
      });
    },
  });
}

export function useDeleteChoreMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ choreId }: { choreId: string; householdId: string }) =>
      choreApi.deleteChore(choreId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chores', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['chores', 'punchcard', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['activities', variables.householdId] });
      eventBus.publish({
        type: APP_EVENTS.HOUSEHOLD_MUTATED,
        payload: { householdId: variables.householdId },
      });
    },
  });
}
