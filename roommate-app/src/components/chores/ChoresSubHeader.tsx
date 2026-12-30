import { SlidersHorizontal, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ChoresSubHeaderProps {
  cycleRange?: string;
  onOpenDutyCharter: () => void;
  onOpenAddChore: () => void;
}

export function ChoresSubHeader({
  cycleRange = '',
  onOpenDutyCharter,
  onOpenAddChore,
}: ChoresSubHeaderProps) {
  return (
    <section
      aria-label="Chores header"
      className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-border"
    >
      <div className="flex flex-col gap-1">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl text-foreground tracking-tight">
          Chores
        </h1>
        {cycleRange && <p className="text-sm text-muted-foreground tabular-nums">{cycleRange}</p>}
      </div>

      {/* Quick Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 self-start lg:self-end shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onOpenDutyCharter}
          className="rm-press inline-flex items-center gap-2 px-4 min-h-11 rounded-lg bg-card hover:bg-surface-container text-foreground font-medium text-sm border border-border transition-colors cursor-pointer shadow-none"
        >
          <SlidersHorizontal className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <span>Duty charter</span>
        </Button>

        <Button
          type="button"
          onClick={onOpenAddChore}
          className="rm-press inline-flex items-center gap-2 px-4 min-h-11 rounded-lg bg-primary hover:opacity-90 text-primary-foreground font-semibold text-sm transition-opacity cursor-pointer shadow-none"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Add chore</span>
        </Button>
      </div>
    </section>
  );
}

export default ChoresSubHeader;
