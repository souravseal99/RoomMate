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
      {/* Filter Chips Bar (7 cols) */}
      <Card className="xl:col-span-7 min-w-0 bg-card p-2 rounded-xl border border-border shadow-none flex flex-col justify-center">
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
            className={`rm-press px-3.5 min-h-11 shrink-0 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums shadow-none ${
              activeFilter === 'all'
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <ListFilter className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>All ({allCount})</span>
          </Button>

          <Button
            type="button"
            aria-pressed={activeFilter === 'mine'}
            variant={activeFilter === 'mine' ? 'default' : 'outline'}
            onClick={() => onFilterChange('mine')}
            className={`rm-press px-3.5 min-h-11 shrink-0 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums shadow-none ${
              activeFilter === 'mine'
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Mine ({mineCount})</span>
          </Button>

          <Button
            type="button"
            aria-pressed={activeFilter === 'today'}
            variant={activeFilter === 'today' ? 'default' : 'outline'}
            onClick={() => onFilterChange('today')}
            className={`rm-press px-3.5 min-h-11 shrink-0 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums shadow-none ${
              activeFilter === 'today'
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Today ({todayCount})</span>
          </Button>

          <Button
            type="button"
            aria-pressed={activeFilter === 'urgent'}
            variant={activeFilter === 'urgent' ? 'default' : 'outline'}
            onClick={() => onFilterChange('urgent')}
            className={`rm-press px-3.5 min-h-11 shrink-0 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums shadow-none ${
              activeFilter === 'urgent'
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'bg-surface-container text-muted-foreground hover:text-foreground hover:bg-surface-container-high border-transparent'
            }`}
          >
            <Flame
              aria-hidden="true"
              className={`w-3.5 h-3.5 shrink-0 ${activeFilter === 'urgent' ? 'fill-primary-foreground' : 'text-primary'}`}
            />
            <span>Urgent ({urgentCount})</span>
          </Button>
        </div>
      </Card>

      {/* Household Progress Ribbon (5 cols) */}
      <Card className="@container xl:col-span-5 bg-card p-4 rounded-xl border border-border shadow-none flex flex-col justify-center gap-2.5">
        <div className="flex items-start justify-between gap-3 w-full">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-surface-container border border-border text-primary flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </div>

            <div className="flex flex-col min-w-0 gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sm text-foreground tabular-nums">
                  {totalCount > 0 ? `${harmonyScore}% completed` : 'No duties logged'}
                </span>
                {completedCount > 0 && (
                  <Badge
                    variant="outline"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-primary border-border text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    <Flame className="w-3 h-3 fill-primary text-primary" aria-hidden="true" />
                    Streak
                  </Badge>
                )}
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {totalCount > 0
                  ? `${completedCount} of ${totalCount} done this cycle`
                  : 'Add chores below to start tracking'}
              </span>
            </div>
          </div>

          <span className="text-xs text-muted-foreground font-medium whitespace-nowrap tabular-nums shrink-0 pt-0.5">
            {completedCount}/{totalCount}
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
            className="h-full bg-primary rounded-full motion-safe:transition-[width] motion-safe:duration-300"
            style={{ width: `${Math.min(100, Math.max(0, harmonyScore))}%` }}
          />
        </div>
      </Card>
    </section>
  );
}

export default HarmonyHealthMeter;
