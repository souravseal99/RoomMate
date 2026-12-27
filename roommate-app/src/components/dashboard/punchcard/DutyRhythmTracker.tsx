import type { ChoreItem, WeekDayDutyMetric } from '@/types/choreTypes';
import { cn } from '@/utils/utils';
import { formatChoreDue } from './punchcardUtils';

interface NextRotationNote {
  assigneeName: string;
  description: string;
  nextDue?: string | null;
}

interface DutyRhythmTrackerProps {
  rhythmCompleted: number;
  rhythmTotal: number;
  rhythmPercent: number;
  weekDays: WeekDayDutyMetric[];
  nextRotationNote?: NextRotationNote | null;
  nextChore?: ChoreItem | null;
}

export function DutyRhythmTracker({
  rhythmCompleted,
  rhythmTotal,
  rhythmPercent,
  weekDays,
  nextRotationNote,
  nextChore,
}: Readonly<DutyRhythmTrackerProps>) {
  const nextSummary = nextRotationNote
    ? `${nextRotationNote.assigneeName} · ${nextRotationNote.description}`
    : nextChore
      ? `${nextChore.assignedToName || 'Flatmate'} · ${nextChore.description}`
      : 'All caught up';

  const nextDueLabel = nextRotationNote?.nextDue
    ? formatChoreDue(nextRotationNote.nextDue)
    : nextChore
      ? formatChoreDue(nextChore.nextDue)
      : 'Rhythm on track';

  return (
    <div className="bg-card border border-border p-3 rounded-xl space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-xs text-foreground font-display">Flat Duty Rhythm</span>
        <span className="text-emerald-600 dark:text-emerald-400 font-semibold font-mono tabular-nums">
          {rhythmCompleted} of {rhythmTotal} done ({rhythmPercent}%)
        </span>
      </div>

      <div className="overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pt-0.5">
        <div className="grid grid-cols-7 gap-1 min-w-[280px]">
          {weekDays.map((dayMetric, idx) => {
            const isCompleted =
              dayMetric.status === 'completed' || dayMetric.status === 'today-done';
            const isPending = dayMetric.status === 'pending';
            const isMissed = dayMetric.status === 'missed';
            const isRest = dayMetric.status === 'rest';

            return (
              <div
                key={`day-${dayMetric.date || dayMetric.day}-${idx}`}
                title={`${dayMetric.date || dayMetric.day}: ${dayMetric.completedCount}/${dayMetric.totalCount} completed (${dayMetric.status})`}
                className={cn(
                  'flex flex-col items-center gap-1 p-1 rounded-lg border transition-all',
                  dayMetric.isToday
                    ? 'bg-primary/5 border-primary/40 shadow-xs'
                    : isCompleted
                      ? 'bg-card border-border'
                      : isMissed
                        ? 'bg-destructive/5 border-destructive/30'
                        : 'bg-card border-border/60 opacity-60'
                )}
              >
                <span
                  className={cn(
                    'text-[9px] font-mono',
                    dayMetric.isToday
                      ? 'text-primary font-bold'
                      : isMissed
                        ? 'text-destructive font-semibold'
                        : 'text-muted-foreground'
                  )}
                >
                  {dayMetric.day}
                </span>
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    isPending
                      ? 'bg-primary motion-safe:animate-pulse'
                      : isCompleted
                        ? 'bg-emerald-500'
                        : isMissed
                          ? 'bg-destructive'
                          : isRest
                            ? 'bg-muted-foreground/20'
                            : 'bg-muted-foreground/30'
                  )}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-1.5 flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/60">
        <span className="truncate pr-2">Next: {nextSummary}</span>
        <span className="text-foreground font-semibold shrink-0 font-mono">{nextDueLabel}</span>
      </div>
    </div>
  );
}
