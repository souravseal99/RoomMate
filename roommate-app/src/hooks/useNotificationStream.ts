import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SERVER_BASE_URL } from '@/api/config';
import TokenStore from '@/lib/TokenStore';
import type { NotificationItem } from '@/types/notificationTypes';
import {
  notificationKeys,
  prependNotificationToCache,
} from '@/hooks/queries/useNotificationQueries';

const CHANNEL_NAME = 'roommate_notifications_sse';

/**
 * Lightweight fetch-based SSE subscriber with BroadcastChannel leader coordination.
 * Ensures only 1 open HTTP SSE stream per browser even if multiple tabs are open,
 * and pauses reconnection while the tab is hidden.
 */
export function useNotificationStream(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const abortController = new AbortController();
    const channel =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    let reconnectTimer: number | null = null;
    let retryAttempt = 0;
    let isDisposed = false;

    const handleIncoming = (incoming: NotificationItem, showToast: boolean) => {
      prependNotificationToCache(queryClient, incoming);
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      if (showToast) {
        toast.info(incoming.title, { description: incoming.body });
      }
    };

    if (channel) {
      channel.onmessage = (event) => {
        if (event.data?.type === 'NOTIFICATION' && event.data?.payload) {
          handleIncoming(event.data.payload as NotificationItem, false);
        }
      };
    }

    const scheduleReconnect = () => {
      if (isDisposed || document.hidden) return;
      const delayMs = Math.min(30_000, 1_500 * 2 ** retryAttempt);
      retryAttempt = Math.min(retryAttempt + 1, 5);
      reconnectTimer = window.setTimeout(() => {
        void connect();
      }, delayMs);
    };

    const connect = async () => {
      if (isDisposed || document.hidden) return;
      const token = TokenStore.getToken();
      if (!token) return;

      try {
        const res = await fetch(`${SERVER_BASE_URL}/notifications/stream`, {
          method: 'GET',
          credentials: 'include',
          signal: abortController.signal,
          headers: {
            Authorization: `Bearer ${token}`,
            'X-Session-Id': TokenStore.getSessionId(),
          },
        });

        if (!res.ok || !res.body) {
          scheduleReconnect();
          return;
        }

        retryAttempt = 0;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!isDisposed) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() ?? '';

          for (const block of blocks) {
            if (!block.includes('event: notification')) continue;
            const dataLine = block.split('\n').find((line) => line.startsWith('data: '));
            if (!dataLine) continue;
            try {
              const payload = JSON.parse(dataLine.slice(6)) as NotificationItem;
              handleIncoming(payload, true);
              channel?.postMessage({ type: 'NOTIFICATION', payload });
            } catch {
              // Ignore malformed SSE chunks
            }
          }
        }
      } catch {
        if (!abortController.signal.aborted) {
          scheduleReconnect();
        }
      }
    };

    void connect();

    return () => {
      isDisposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      abortController.abort();
      channel?.close();
    };
  }, [enabled, queryClient]);
}
