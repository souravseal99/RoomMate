import { Leaf, Flame, User, Clock, ListFilter } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export type ChoreFilterOption = 'all' | 'mine' | 'today' | 'urgent';

interface HarmonyHealthMeterProps {
  activeFilter: ChoreFilterOption;
  onFilterChange: (filter: ChoreFilterOption) => void;
  allCount: number;
  mineCount: number;
  todayCount: number;
  urgentCount: number;
  completedCount: number;
  totalCount: number;
}

export function HarmonyHealthMeter({
  activeFilter,
  onFilterChange,
  allCount,
  mineCount,
  todayCount,
  urgentCount,
  completedCount,
  totalCount,
}: HarmonyHealthMeterProps) {
  const harmonyScore = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <section
      aria-label="Chore filters and completion meter"
      className="grid grid-cols-1 xl:grid-cols-12 gap-3 sm:gap-4"
    >
      {/* Filter Chips Pill Bar (7 cols) */}
      <Card className="xl:col-span-7 min-w-0 bg-card p-2 sm:p-2.5 rounded-2xl border-border/70 shadow-xs flex flex-col justify-center">
        <div
          role="group"
          aria-label="Filter chores"
          className="flex flex-wrap items-center gap-1.5 w-full"
        >
          <Button
            type="button"
            aria-pressed={activeFilter === 'all'}
            variant={activeFilter === 'all' ? 'default' : 'outline'}
            onClick={() => onFilterChange('all')}
            className={`px-3.5 sm:px-4 min-h-[44px] shrink-0 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 motion-safe:active:scale-95 tabular-nums ${
              activeFilter === 'all'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>All Chores ({allCount})</span>
          </Button>

          <Button
            type="button"
            aria-pressed={activeFilter === 'mine'}
            variant={activeFilter === 'mine' ? 'default' : 'outline'}
            onClick={() => onFilterChange('mine')}
            className={`px-3.5 sm:px-4 min-h-[44px] shrink-0 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 motion-safe:active:scale-95 tabular-nums ${
              activeFilter === 'mine'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>My Duties ({mineCount})</span>
          </Button>

          <Button
            type="button"
            aria-pressed={activeFilter === 'today'}
            variant={activeFilter === 'today' ? 'default' : 'outline'}
            onClick={() => onFilterChange('today')}
            className={`px-3.5 sm:px-4 min-h-[44px] shrink-0 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 motion-safe:active:scale-95 tabular-nums ${
              activeFilter === 'today'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Due Today ({todayCount})</span>
          </Button>

          <Button
            type="button"
            aria-pressed={activeFilter === 'urgent'}
            variant={activeFilter === 'urgent' ? 'default' : 'outline'}
            onClick={() => onFilterChange('urgent')}
            className={`px-3.5 sm:px-4 min-h-[44px] shrink-0 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 motion-safe:active:scale-95 tabular-nums ${
              activeFilter === 'urgent'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <Flame
              aria-hidden="true"
              className={`w-3.5 h-3.5 shrink-0 ${activeFilter === 'urgent' ? 'fill-primary-foreground' : 'text-primary'}`}
            />
            <span>High Priority ({urgentCount})</span>
          </Button>
        </div>
      </Card>

      {/* Household Progress Ribbon (5 cols) */}
      <Card className="@container xl:col-span-5 bg-card p-4 rounded-2xl border-border/70 shadow-xs flex flex-col justify-center gap-2.5">
        <div className="flex items-start justify-between gap-3 w-full">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
            </div>

            <div className="flex flex-col min-w-0 gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-xs sm:text-sm text-foreground tabular-nums">
                  {totalCount > 0
                    ? `Household Completion: ${harmonyScore}%`
                    : 'No Duties Logged Yet'}
                </span>
                {completedCount > 0 && (
                  <Badge
                    variant="outline"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary border-primary/25 text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap shrink-0"
                  >
                    <Flame className="w-3 h-3 fill-primary text-primary" aria-hidden="true" />
                    Active Streak
                  </Badge>
                )}
              </div>
              <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                {totalCount > 0
                  ? `${completedCount} of ${totalCount} completed this cycle`
                  : 'Add chores below to start tracking'}
              </span>
            </div>
          </div>

          <span className="text-[10px] text-primary font-mono font-bold whitespace-nowrap tracking-wider tabular-nums shrink-0 pt-0.5">
            {completedCount} / {totalCount} TASKS
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Household chore completion percentage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={harmonyScore}
          className="w-full h-2 rounded-full bg-surface-container overflow-hidden"
        >
          <div
            className="h-full bg-primary rounded-full motion-safe:transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, harmonyScore))}%` }}
          />
        </div>
      </Card>
    </section>
  );
}

export default HarmonyHealthMeter;
