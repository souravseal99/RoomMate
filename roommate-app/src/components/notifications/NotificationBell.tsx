import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ClipboardCheck,
  Clock,
  Pin,
  Receipt,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatTimeAgo } from '@/utils/utils';
import {
  useDeleteNotificationMutation,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from '@/hooks/queries/useNotificationQueries';
import { useNotificationStream } from '@/hooks/useNotificationStream';
import type { NotificationItem, NotificationType } from '@/types/notificationTypes';

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'EXPENSE_ADDED':
      return Receipt;
    case 'SETTLEMENT_RECORDED':
    case 'PAYMENT_NUDGE':
      return Wallet;
    case 'CHORE_DUE_REMINDER':
    case 'CHORE_NUDGE':
      return Clock;
    case 'CHORE_ASSIGNED':
    case 'CHORE_COMPLETED':
      return ClipboardCheck;
    default:
      return Sparkles;
  }
}

function getDefaultRoute(type: NotificationType): string {
  switch (type) {
    case 'EXPENSE_ADDED':
    case 'SETTLEMENT_RECORDED':
    case 'PAYMENT_NUDGE':
      return '/expenses';
    case 'CHORE_ASSIGNED':
    case 'CHORE_COMPLETED':
    case 'CHORE_DUE_REMINDER':
    case 'CHORE_NUDGE':
      return '/chores';
    default:
      return '/dashboard';
  }
}

function isStickyNudge(type: NotificationType): boolean {
  return type === 'CHORE_NUDGE' || type === 'PAYMENT_NUDGE';
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useNotificationStream(true);
  const { data, isLoading, isError, refetch } = useNotificationsQuery(true, 20);
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();
  const deleteMutation = useDeleteNotificationMutation();

  const rawItems = data?.items ?? [];
  const items = [...rawItems].sort((a, b) => {
    const aSticky = isStickyNudge(a.type) ? 0 : 1;
    const bSticky = isStickyNudge(b.type) ? 0 : 1;
    return aSticky - bSticky;
  });
  const unreadCount = data?.unreadCount ?? 0;

  // Batched read receipt: 1 single PATCH when opening the bell (zero per-item scroll spam)
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && unreadCount > 0 && !markAllMutation.isPending) {
      markAllMutation.mutate();
    }
  };

  const handleItemClick = (item: NotificationItem) => {
    if (!item.readAt) {
      markReadMutation.mutate(item.notificationId);
    }
    setOpen(false);
    const targetRoute =
      typeof item.metadata?.route === 'string' ? item.metadata.route : getDefaultRoute(item.type);
    navigate(targetRoute);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
          className={`w-11 h-11 rounded-full border inline-flex items-center justify-center transition-colors relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            open
              ? 'bg-primary-container border-primary/50 text-primary'
              : 'bg-surface-container hover:bg-surface-container-high border-border text-foreground'
          }`}
        >
          <Bell className="w-5 h-5" aria-hidden="true" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 text-xs font-bold flex items-center justify-center rounded-full bg-primary text-primary-foreground border-2 border-background leading-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 sm:w-96 max-w-[calc(100vw-2rem)] p-0 rounded-xl bg-card border-border shadow-xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-sm text-foreground">Notifications</h3>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
              className="min-h-11 px-3 text-xs font-semibold text-primary hover:text-primary hover:bg-primary/10 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        <ScrollArea className="max-h-80">
          {isLoading ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Loading notifications…
            </div>
          ) : isError ? (
            <div className="p-6 text-center flex flex-col items-center gap-3">
              <p className="text-xs font-semibold text-destructive">
                Could not load notifications.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void refetch()}
                className="min-h-11 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-muted-foreground">
                <Bell className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-foreground">You&apos;re all caught up!</p>
              <p className="text-xs text-muted-foreground">
                New expenses, nudges, and reminders will show up here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {items.map((item) => {
                const Icon = getNotificationIcon(item.type);
                const isUnread = !item.readAt;
                const sticky = isStickyNudge(item.type);
                return (
                  <li key={item.notificationId} className="group flex items-stretch">
                    <button
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className={`flex-1 min-w-0 text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                        sticky || isUnread
                          ? 'bg-primary/5 hover:bg-primary/10'
                          : 'bg-card hover:bg-surface-container-low'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          sticky || isUnread
                            ? 'bg-primary/15 text-primary'
                            : 'bg-surface-container text-muted-foreground'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground truncate flex items-center gap-1.5">
                            {item.title}
                            {sticky && (
                              <Badge
                                variant="secondary"
                                className="px-1.5 py-0 text-xs font-semibold inline-flex items-center gap-0.5 shrink-0"
                              >
                                <Pin className="w-2.5 h-2.5" />
                                Pinned
                              </Badge>
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {formatTimeAgo(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-snug">{item.body}</p>
                      </div>
                      {isUnread && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2"
                        />
                      )}
                    </button>
                    {!sticky && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${item.title}`}
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(item.notificationId)}
                        className="self-center mr-1 min-w-11 min-h-11 text-muted-foreground hover:text-destructive shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
