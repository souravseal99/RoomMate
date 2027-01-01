import { Download, RefreshCw } from 'lucide-react';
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
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-border">
      <div className="flex flex-col gap-1">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl text-foreground tracking-tight">
          Expenses
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {hasPendingDebts ? 'Active balances pending' : 'All balances square'} ·{' '}
          <span className="font-medium text-foreground">
            {activeMembersCount} {activeMembersCount === 1 ? 'member' : 'members'}
          </span>{' '}
          in {householdName}
        </p>
      </div>

      {/* Mode Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <Button
          type="button"
          variant="outline"
          onClick={onExportCsv}
          className="rm-press flex-1 sm:flex-initial px-4 min-h-11 bg-card hover:bg-surface-container text-foreground font-medium text-sm rounded-lg border-border transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-none"
        >
          <Download className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onOpenSundaySquareUp}
          className="rm-press flex-1 sm:flex-initial px-4 min-h-11 bg-card hover:bg-surface-container text-foreground font-medium text-sm rounded-lg border-border transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-none"
        >
          <RefreshCw className="w-4 h-4 text-primary" aria-hidden="true" />
          <span>Sunday Square-Up</span>
        </Button>
      </div>
    </div>
  );
}

export default ExpensesSubHeader;
