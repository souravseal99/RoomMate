import { Receipt, Download, RefreshCw } from 'lucide-react';
import type { HouseholdMember } from '@/types/householdTypes';
import { Button } from '@/components/ui/button';

interface ExpensesSubHeaderProps {
  householdName: string;
  members: HouseholdMember[];
  hasPendingDebts?: boolean;
  onExportCsv: () => void;
  onOpenSundaySquareUp: () => void;
}

export function ExpensesSubHeader({
  householdName,
  members,
  hasPendingDebts = false,
  onExportCsv,
  onOpenSundaySquareUp,
}: ExpensesSubHeaderProps) {
  const activeMembersCount = members.length;

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2 pb-1">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary shrink-0">
            <Receipt className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
            Expenses &amp; Settlement Hub
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground tabular-nums">
          {hasPendingDebts ? 'Active balances pending' : 'All balances square'} •{' '}
          <span className="font-semibold text-primary">
            {activeMembersCount} {activeMembersCount === 1 ? 'flatmate' : 'flatmates'} active
          </span>{' '}
          in <span className="font-medium text-foreground">{householdName}</span>
        </p>
      </div>

      {/* Mode Action Pills */}
      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <Button
          type="button"
          variant="outline"
          onClick={onExportCsv}
          className="flex-1 sm:flex-initial px-4 min-h-[44px] bg-surface-container hover:bg-surface-container-high text-foreground font-semibold text-xs rounded-full border-border/60 transition-all flex items-center justify-center gap-1.5 cursor-pointer motion-safe:active:scale-95 shadow-xs"
        >
          <Download className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>

        <Button
          type="button"
          onClick={onOpenSundaySquareUp}
          className="flex-1 sm:flex-initial px-4 min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-full shadow-sm border-b-2 border-primary-fixed-dim transition-all flex items-center justify-center gap-1.5 cursor-pointer motion-safe:active:scale-95"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Sunday Square-Up</span>
        </Button>
      </div>
    </div>
  );
}

export default ExpensesSubHeader;
