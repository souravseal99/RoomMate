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
      className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2 pb-1"
    >
      <div className="flex flex-col gap-1.5">
        {cycleRange && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground font-mono font-medium">
              {cycleRange}
            </span>
          </div>
        )}

        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
          Household Chores &amp; Daily Duties
        </h1>

        <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
          Shared duty board • Quick task checkoffs, roster filtering, and fair rota schedules
        </p>
      </div>

      {/* Quick Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onOpenDutyCharter}
          className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-full bg-surface-container hover:bg-surface-container-high text-foreground font-semibold text-xs sm:text-sm border-border/60 transition-all cursor-pointer motion-safe:active:scale-95 shadow-xs"
        >
          <SlidersHorizontal className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <span>Duty Charter</span>
        </Button>

        <Button
          type="button"
          onClick={onOpenAddChore}
          className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm shadow-xs border-b-2 border-primary-fixed-dim transition-all cursor-pointer motion-safe:active:scale-95"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Add Chore</span>
        </Button>
      </div>
    </section>
  );
}

export default ChoresSubHeader;
