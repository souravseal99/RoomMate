import { Trash2 } from 'lucide-react';
import type { ChoreItem } from '@/types/choreTypes';
import { Button } from '@/components/ui/button';
import { ChoresEmptyState } from './ChoresEmptyState';

interface WhiteboardTimelineBoardProps {
  todayChores: ChoreItem[];
  upcomingChores: ChoreItem[];
  completedChores: ChoreItem[];
  currentUserId?: string | null;
  isAdmin?: boolean;
  onToggleChore: (chore: ChoreItem) => void;
  onDeleteChore: (choreId: string) => void;
  onRequestSwap: (chore: ChoreItem) => void;
  onTakeOverChore: (chore: ChoreItem) => void;
  onOpenAddChore?: () => void;
}

function formatChoreSchedule(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Scheduled';
    const dayName = d.toLocaleDateString(undefined, { weekday: 'short' });
    const timeStr = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return `${dayName}, ${timeStr}`;
  } catch {
    return 'Scheduled';
  }
}

function formatPriority(priority?: string | null): string {
  if (!priority) return 'Medium';
  return priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
}

export function WhiteboardTimelineBoard({
  todayChores,
  upcomingChores,
  completedChores,
  currentUserId,
  isAdmin = false,
  onToggleChore,
  onDeleteChore,
  onRequestSwap,
  onTakeOverChore,
  onOpenAddChore,
}: WhiteboardTimelineBoardProps) {
  const isAssignedToSelf = (chore: ChoreItem) =>
    !!currentUserId && chore.assignedToId === currentUserId;
  const canManageChore = (chore: ChoreItem) => isAdmin || isAssignedToSelf(chore);

  const totalFiltered = todayChores.length + upcomingChores.length + completedChores.length;

  if (totalFiltered === 0) {
    return (
      <div className="w-full">
        <ChoresEmptyState onAddChore={onOpenAddChore} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* SECTION 1: Due Today */}
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-medium text-muted-foreground tracking-wide">Due Today</h3>

        {todayChores.length === 0 ? (
          <div className="p-4 text-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
            No duties pending today.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {todayChores.map((chore) => {
              const enableChoreManagement = canManageChore(chore);
              const meta = [
                chore.assignedToName || 'Open',
                chore.frequency ? chore.frequency.replace('-', ' ') : 'Once',
                formatPriority(chore.priority),
              ].join(' · ');

              return (
                <div
                  key={chore.choreId}
                  className="rounded-lg border border-border bg-surface-container/50 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold text-foreground truncate ${
                        chore.completed ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {chore.description}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{meta}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onRequestSwap(chore)}
                      disabled={!enableChoreManagement}
                      className="rm-press min-h-11 px-3 rounded-lg bg-card hover:bg-surface-container text-foreground font-medium text-xs border-border cursor-pointer disabled:opacity-50"
                    >
                      Swap
                    </Button>

                    <Button
                      type="button"
                      variant={chore.completed ? 'outline' : 'default'}
                      onClick={() => onToggleChore(chore)}
                      disabled={!enableChoreManagement}
                      className="rm-press min-h-11 px-3.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 font-semibold text-xs cursor-pointer disabled:opacity-50"
                    >
                      {chore.completed ? 'Undo' : 'Done'}
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteChore(chore.choreId)}
                      disabled={!enableChoreManagement}
                      aria-label={`Delete ${chore.description}`}
                      className="min-h-11 min-w-11 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: Upcoming This Week */}
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-medium text-muted-foreground tracking-wide">
          Upcoming This Week
        </h3>

        {upcomingChores.length === 0 ? (
          <div className="p-4 text-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
            No upcoming chores scheduled.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {upcomingChores.map((chore) => {
              const isSelf = isAssignedToSelf(chore);
              const enableChoreManagement = canManageChore(chore);

              return (
                <div
                  key={chore.choreId}
                  className="rounded-lg border border-border bg-surface-container/50 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {chore.description}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {chore.assignedToName || 'Open'} · {formatChoreSchedule(chore.nextDue)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onRequestSwap(chore)}
                      disabled={!enableChoreManagement}
                      className="rm-press min-h-11 px-3 rounded-lg bg-card hover:bg-surface-container text-foreground font-medium text-xs border-border cursor-pointer disabled:opacity-50"
                    >
                      Swap
                    </Button>

                    {!isSelf && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => onTakeOverChore(chore)}
                        disabled={!enableChoreManagement}
                        className="rm-press min-h-11 px-3 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border-primary/25 font-medium text-xs cursor-pointer disabled:opacity-50"
                      >
                        Take Over
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteChore(chore.choreId)}
                      disabled={!enableChoreManagement}
                      aria-label={`Delete ${chore.description}`}
                      className="min-h-11 min-w-11 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 3: Completed */}
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-medium text-muted-foreground tracking-wide">Completed</h3>

        {completedChores.length === 0 ? (
          <div className="p-4 text-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
            No completed chores yet this cycle.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {completedChores.slice(0, 5).map((chore) => (
              <div
                key={chore.choreId}
                className="rounded-lg border border-border/60 bg-surface-container/30 px-3.5 py-2.5 flex items-center justify-between gap-3 min-w-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground/80 line-through truncate">
                    {chore.description}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    Done by {chore.assignedToName || 'Flatmate'}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onToggleChore(chore)}
                  disabled={!canManageChore(chore)}
                  aria-label={`Reopen "${chore.description}"`}
                  className="rm-press min-h-11 px-3 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer shrink-0 disabled:opacity-50"
                >
                  Reopen
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default WhiteboardTimelineBoard;
