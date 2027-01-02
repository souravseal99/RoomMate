import { lazy, Suspense, useState, useMemo } from 'react';
import { SmilePlus, Bell } from 'lucide-react';
import type { Theme } from 'emoji-picker-react';

const EmojiPicker = lazy(() => import('emoji-picker-react'));
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import useHousehold from '@/hooks/useHousehold';
import { useTheme } from '@/contexts/ThemeContext';
import {
  useActivityFeedQuery,
  useToggleReactionMutation,
} from '@/hooks/queries/useActivityQueries';
import type { ActivityItem } from '@/types/activityTypes';
import { cn, formatCurrency } from '@/utils/utils';

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays}d ago`;
  } catch {
    return 'Recently';
  }
}

export function ActivityFeedSection() {
  const { activeHousehold } = useHousehold();
  const householdId = activeHousehold?.householdId;
  const { themeName } = useTheme();
  const isDark =
    themeName === 'dark' ||
    (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));

  const [filter, setFilter] = useState<'all' | 'expense' | 'chore'>('all');
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);

  const {
    data: activities = [],
    isLoading,
    isError,
    refetch,
  } = useActivityFeedQuery(householdId, filter);
  const toggleReactionMutation = useToggleReactionMutation(householdId);

  const handleSelectEmoji = (activityId: string, emoji: string) => {
    toggleReactionMutation.mutate({ activityId, emoji });
    setOpenPickerId(null);
  };

  const filteredItems = useMemo(() => {
    if (!activities) return [];
    if (filter === 'all') return activities;
    if (filter === 'expense')
      return activities.filter((a) => a.type === 'EXPENSE' || a.type === 'SETTLEMENT');
    if (filter === 'chore')
      return activities.filter((a) => a.type === 'CHORE_COMPLETED' || a.type === 'NUDGE');
    return activities;
  }, [activities, filter]);

  const getAvatarStyle = (item: ActivityItem) => {
    if (item.type === 'SETTLEMENT') {
      return 'bg-primary text-primary-foreground border-transparent';
    }
    return 'bg-surface-container text-foreground border-border';
  };

  const renderActionContent = (item: ActivityItem) => {
    const rawName = item.user?.name || 'Flatmate';
    const userName = rawName.split(' ')[0];

    if (item.type === 'EXPENSE') {
      const amount =
        item.metadata?.amount !== undefined ? formatCurrency(Number(item.metadata.amount)) : '';
      const desc = item.metadata?.merchant || item.description || '';
      return (
        <span>
          <strong className="font-semibold text-foreground">{userName}</strong> logged{' '}
          {amount && (
            <strong className="font-semibold text-foreground tabular-nums">{amount} </strong>
          )}
          <span>{desc}</span>
        </span>
      );
    }

    if (item.type === 'CHORE_COMPLETED') {
      const choreName = item.metadata?.choreName || item.metadata?.choreDescription || 'a chore';
      return (
        <span>
          <strong className="font-semibold text-foreground">{userName}</strong> completed{' '}
          <span className="font-medium text-foreground">{choreName}</span>
        </span>
      );
    }

    if (item.type === 'SETTLEMENT') {
      const amount =
        item.metadata?.amount !== undefined ? formatCurrency(Number(item.metadata.amount)) : '';
      const recipient = item.metadata?.recipientName || 'a flatmate';
      return (
        <span>
          <strong className="font-semibold text-foreground">{userName}</strong> settled{' '}
          {amount && (
            <strong className="font-semibold text-foreground tabular-nums">{amount} </strong>
          )}
          with <span className="font-medium text-foreground">{recipient}</span>
        </span>
      );
    }

    if (item.type === 'NUDGE') {
      const choreName = item.metadata?.choreDescription || 'overdue chore';
      return (
        <span>
          <strong className="font-semibold text-foreground">{userName}</strong> nudged you for{' '}
          <span className="font-medium text-foreground">{choreName}</span>
        </span>
      );
    }

    // Fallback for custom activities
    return (
      <span>
        <strong className="font-semibold text-foreground">{userName}</strong> {item.title}
      </span>
    );
  };

  const renderSubtitle = (item: ActivityItem) => {
    const timeStr = formatRelativeTime(item.createdAt);

    if (item.type === 'CHORE_COMPLETED') {
      return (
        <div className="flex items-center gap-1.5 text-xs mt-0.5">
          <span className="text-primary font-medium">Chore completed</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground tabular-nums">{timeStr}</span>
        </div>
      );
    }

    if (item.type === 'NUDGE') {
      return (
        <div className="flex items-center gap-1.5 text-xs mt-0.5">
          <span className="text-destructive font-medium inline-flex items-center gap-1">
            <Bell className="w-3 h-3" aria-hidden="true" /> Action needed
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground tabular-nums">{timeStr}</span>
        </div>
      );
    }

    if (item.type === 'SETTLEMENT') {
      const rawMethod = item.metadata?.method || '';
      const method =
        !rawMethod || rawMethod.toLowerCase().includes('ach') ? 'Off-app payment' : rawMethod;
      return (
        <p className="text-muted-foreground text-xs mt-0.5">
          {timeStr} · {method}
        </p>
      );
    }

    // Expense
    const notes = item.metadata?.category || item.description || 'Shared expense';
    return (
      <p className="text-muted-foreground text-xs mt-0.5">
        {timeStr} · {notes}
      </p>
    );
  };

  return (
    <Card
      id="activity-pulse-feed"
      aria-label="Household activity"
      className="bg-card rounded-xl p-5 border border-border shadow-none space-y-3 min-w-0"
    >
      {/* Header with Segmented Filter Tabs */}
      <CardHeader className="p-0 flex flex-wrap items-center justify-between border-b border-border pb-3 space-y-0 gap-2">
        <CardTitle>
          <h2 className="text-base font-semibold tracking-tight text-foreground truncate">
            Activity
          </h2>
        </CardTitle>

        <div
          role="group"
          aria-label="Filter household activity"
          className="inline-flex bg-surface-container border border-border p-0.5 rounded-lg shrink-0"
        >
          {(['all', 'expense', 'chore'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={filter === tab}
              onClick={() => setFilter(tab)}
              className={cn(
                'px-3 min-h-11 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer',
                filter === tab
                  ? 'bg-card text-foreground border border-border'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </CardHeader>

      {/* Feed List */}
      <CardContent className="p-0 max-h-80 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]">
        <div className="flex flex-col">
          {isLoading && filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Loading household activity...
            </div>
          ) : isError ? (
            <div role="alert" className="py-6 text-center space-y-2">
              <p className="text-xs font-medium text-destructive">
                Could not load recent activity.
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="rm-press min-h-11 px-4 rounded-lg border border-border bg-surface-container text-xs font-semibold text-foreground hover:bg-surface-container-high cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No recent household activities found.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const displayEmoji = item.userReactedEmoji || item.dominantEmoji;
              const reactionCount = item.totalReactionCount;
              const hasReactions = reactionCount > 0 && Boolean(displayEmoji);
              const userInitial = (item.user?.name || 'F').charAt(0).toUpperCase();

              return (
                <div key={item.id}>
                  <div className="py-3 sm:py-3.5 flex items-center justify-between gap-3 transition-colors">
                    {/* Left: Squircle Avatar + Content */}
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        className={cn(
                          'w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-xs',
                          getAvatarStyle(item)
                        )}
                      >
                        <AvatarFallback className="rounded-xl font-bold text-xs sm:text-sm bg-transparent">
                          {userInitial}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <p className="text-xs sm:text-[13px] text-foreground leading-snug line-clamp-2">
                          {renderActionContent(item)}
                        </p>
                        {renderSubtitle(item)}
                      </div>
                    </div>

                    {/* Right: Reaction Pill Button with Emoji Picker Popover */}
                    <Popover
                      open={openPickerId === item.id}
                      onOpenChange={(open) => setOpenPickerId(open ? item.id : null)}
                    >
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-label={
                            hasReactions
                              ? `Reaction ${displayEmoji} ${reactionCount}. Click to pick or change emoji reaction.`
                              : 'Add emoji reaction'
                          }
                          className={cn(
                            'rm-press min-h-11 min-w-11 h-auto px-2.5 py-1 text-xs rounded-full border transition-colors shrink-0 flex items-center justify-center gap-1.5 cursor-pointer',
                            item.userReacted
                              ? 'bg-primary/10 border-primary/40 text-primary font-semibold hover:bg-primary/20'
                              : 'bg-card border-border hover:bg-surface-container text-foreground'
                          )}
                        >
                          {hasReactions ? (
                            <>
                              <span className="text-sm leading-none">{displayEmoji}</span>
                              <span className="text-xs font-bold tabular-nums">
                                {reactionCount}
                              </span>
                            </>
                          ) : (
                            <SmilePlus
                              className="w-4 h-4 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </PopoverTrigger>

                      <PopoverContent
                        className="p-0 border-none shadow-2xl z-50 w-auto bg-transparent"
                        align="end"
                        side="top"
                      >
                        <Suspense
                          fallback={
                            <div className="flex h-[350px] w-[300px] items-center justify-center rounded-xl border border-border bg-card text-xs text-muted-foreground">
                              Loading emojis...
                            </div>
                          }
                        >
                          <EmojiPicker
                            theme={(isDark ? 'dark' : 'light') as Theme}
                            onEmojiClick={(emojiData) =>
                              handleSelectEmoji(item.id, emojiData.emoji)
                            }
                            lazyLoadEmojis
                            previewConfig={{ showPreview: false }}
                            searchPlaceholder="Search emoji..."
                            width={300}
                            height={350}
                          />
                        </Suspense>
                      </PopoverContent>
                    </Popover>
                  </div>
                  {idx < filteredItems.length - 1 && <Separator className="bg-border/60" />}
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default ActivityFeedSection;
