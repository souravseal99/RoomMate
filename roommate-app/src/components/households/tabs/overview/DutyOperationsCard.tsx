import { Award, CheckCircle2, CheckSquare, Sparkles, Trash2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface OverviewChoreItem {
  choreId: string;
  description: string;
  priority?: string | null;
  frequency: string;
  nextDue: string | Date;
  completed: boolean;
  assignedToId?: string | null;
  assignedToName?: string | null;
}

interface DutyOperationsCardProps {
  totalTasks: number;
  completedTasks: number;
  completionPercentage: number;
  upNextChore: OverviewChoreItem | null;
  recentlyCompleted: OverviewChoreItem[];
  currentUserId?: string | null;
  isReminding?: boolean;
  onRemindChore: () => void;
}

export function DutyOperationsCard({
  totalTasks,
  completedTasks,
  completionPercentage,
  upNextChore,
  recentlyCompleted,
  currentUserId,
  isReminding = false,
  onRemindChore,
}: Readonly<DutyOperationsCardProps>) {
  return (
    <Card className="@container bg-card rounded-xl p-5 sm:p-6 shadow-xs border-border flex flex-col gap-4">
      <CardHeader className="p-0 flex flex-row items-center justify-between gap-3 space-y-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <CheckSquare className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <CardTitle className="font-bold text-sm text-foreground font-display leading-tight">
              <h2>Duty Operations</h2>
            </CardTitle>
            <p className="text-xs text-muted-foreground font-mono tabular-nums">
              {totalTasks > 0
                ? `Household tasks: ${completedTasks} of ${totalTasks} completed`
                : 'No chores registered yet'}
            </p>
          </div>
        </div>
        {totalTasks > 0 && (
          <Badge
            variant="outline"
            className="px-2.5 py-1 rounded-full bg-primary/10 text-primary border-primary/25 font-mono text-xs font-bold uppercase tabular-nums shrink-0"
          >
            {completionPercentage}% Done
          </Badge>
        )}
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-4">
        <div className="bg-surface-container rounded-xl p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-semibold text-foreground font-display">Weekly Completion</span>
            <span className="font-mono font-bold text-primary tabular-nums">
              {completedTasks} / {totalTasks} ({completionPercentage}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Weekly chore completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completionPercentage}
            className="w-full h-2.5 rounded-full bg-surface-container-high overflow-hidden flex"
          >
            <div
              className="h-full bg-primary rounded-full motion-safe:transition-[width] duration-500"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-muted-foreground text-xs font-mono pt-1">
            <span>Minimum target: 70%</span>
            <span className="text-secondary font-bold flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Active Space
            </span>
          </div>
        </div>

        {upNextChore ? (
          <div className="bg-surface-container-low border border-border p-3.5 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-secondary/10 border border-secondary/20 text-secondary flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-mono font-bold text-primary uppercase tracking-wider">
                  Up Next • Due{' '}
                  {new Date(upNextChore.nextDue).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
                <span className="font-bold text-xs text-foreground truncate">
                  {upNextChore.assignedToName || 'Unassigned'}: {upNextChore.description}
                </span>
                <span className="text-xs text-muted-foreground truncate font-mono">
                  Priority: {upNextChore.priority} • {upNextChore.frequency}
                </span>
              </div>
            </div>
            {upNextChore.assignedToName &&
              upNextChore.assignedToId &&
              upNextChore.assignedToId !== currentUserId && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isReminding}
                  onClick={onRemindChore}
                  className="rm-press px-3 py-1.5 min-h-11 rounded-lg bg-surface-container hover:bg-surface-container-high text-foreground font-medium text-xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isReminding ? 'Sending…' : 'Remind'}
                </Button>
              )}
          </div>
        ) : (
          <div className="bg-surface-container-low border border-border/60 p-3.5 rounded-xl flex items-center gap-2.5 text-xs text-muted-foreground">
            <Sparkles className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span>All scheduled household duties are completed!</span>
          </div>
        )}

        {recentlyCompleted.length > 0 && (
          <div className="flex flex-col gap-2 pt-1">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
              Recently Completed
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recentlyCompleted.map((chore) => (
                <div
                  key={chore.choreId}
                  className="bg-surface-container p-2.5 rounded-xl flex items-center gap-2 border border-border/60"
                >
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-xs text-foreground truncate">
                      {chore.description}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">
                      {chore.assignedToName || 'Roommate'} • Done
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
