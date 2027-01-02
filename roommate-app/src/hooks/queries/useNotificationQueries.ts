import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { notificationApi } from '@/api/notificationApi';
import type { NotificationItem, NotificationsListResponse } from '@/types/notificationTypes';
import { buildNudgeCooldownToastMessage } from '@/utils/nudgeCooldown';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (limit = 20) => [...notificationKeys.all, 'list', limit] as const,
};

export function useNotificationsQuery(enabled = true, limit = 20) {
  return useQuery<NotificationsListResponse>({
    queryKey: notificationKeys.list(limit),
    queryFn: () => notificationApi.list(limit),
    enabled,
    staleTime: 30_000,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => notificationApi.markRead(notificationId),
    onSuccess: (result) => {
      queryClient.setQueriesData<NotificationsListResponse>(
        { queryKey: notificationKeys.all },
        (prev) => {
          if (!prev) return prev;
          return {
            unreadCount: result.unreadCount,
            items: prev.items.map((item) =>
              item.notificationId === result.notificationId
                ? { ...item, readAt: item.readAt ?? new Date().toISOString() }
                : item
            ),
          };
        }
      );
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      queryClient.setQueriesData<NotificationsListResponse>(
        { queryKey: notificationKeys.all },
        (prev) => {
          if (!prev) return prev;
          const nowIso = new Date().toISOString();
          return {
            unreadCount: 0,
            items: prev.items.map((item) => ({ ...item, readAt: item.readAt ?? nowIso })),
          };
        }
      );
    },
  });
}

export function useDeleteNotificationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => notificationApi.remove(notificationId),
    onSuccess: (result) => {
      queryClient.setQueriesData<NotificationsListResponse>(
        { queryKey: notificationKeys.all },
        (prev) => {
          if (!prev) return prev;
          return {
            unreadCount: result.unreadCount,
            items: prev.items.filter((item) => item.notificationId !== result.notificationId),
          };
        }
      );
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Could not delete notification');
    },
  });
}

export function useSendPaymentNudgeMutation() {
  return useMutation({
    mutationFn: (payload: {
      householdId: string;
      recipientId: string;
      recipientName: string;
      amount?: number;
    }) =>
      notificationApi.sendPaymentNudge({
        householdId: payload.householdId,
        recipientId: payload.recipientId,
        amount: payload.amount,
      }),
    onSuccess: (_data, variables) => {
      toast.success(`Payment reminder sent to ${variables.recipientName} (1 nudge/day limit)`);
    },
    onError: (err: any, variables) => {
      const status = err?.response?.status;
      const data = err?.response?.data?.data;
      if (status === 429) {
        toast.info(
          buildNudgeCooldownToastMessage(
            variables.recipientName,
            data?.nextAllowedAt,
            data?.lastNudgedAt
          )
        );
        return;
      }
      toast.error(err?.response?.data?.message || 'Could not send payment reminder');
    },
  });
}

export function prependNotificationToCache(
  queryClient: ReturnType<typeof useQueryClient>,
  incoming: NotificationItem
) {
  queryClient.setQueriesData<NotificationsListResponse>(
    { queryKey: notificationKeys.all },
    (prev) => {
      if (!prev) return prev;
      if (prev.items.some((item) => item.notificationId === incoming.notificationId)) {
        return prev;
      }
      return {
        items: [incoming, ...prev.items].slice(0, 50),
        unreadCount: prev.unreadCount + (incoming.readAt ? 0 : 1),
      };
    }
  );
}
