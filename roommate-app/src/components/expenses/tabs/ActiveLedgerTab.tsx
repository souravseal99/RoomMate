import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/utils';
import { QuickSplitDock } from './QuickSplitDock';
import { FlatmateStandingsCard } from './FlatmateStandingsCard';
import { MonthlySharedCeilingCard } from './MonthlySharedCeilingCard';
import { SharedActivityLedger } from './SharedActivityLedger';
import type { ExpenseResponse, BalanceEntry } from '@/types/expenseTypes';
import type { HouseholdMember } from '@/types/householdTypes';

interface ActiveLedgerTabProps {
  householdId: string;
  householdMembers: HouseholdMember[];
  monthlyCommunalBudget?: number;
  currentUserId: string;
  expenses: ExpenseResponse[];
  balances: BalanceEntry[];
  netBalance: number;
  hasPendingDebts: boolean;
  pendingTransfersCount?: number;
  onQuickSettle: () => void;
  onOpenBudgetsTab?: () => void;
  onOpenTransfersTab?: () => void;
  onDeleteExpense: (expenseId: string) => void;
  deletingExpenseId?: string | null;
  onOpenSettleModal?: (target?: {
    fromUserId: string;
    fromName: string;
    toUserId: string;
    toName: string;
    amount: number;
  }) => void;
}

export function ActiveLedgerTab({
  householdId,
  householdMembers,
  monthlyCommunalBudget,
  currentUserId,
  expenses,
  balances,
  netBalance,
  hasPendingDebts,
  pendingTransfersCount = 0,
  onQuickSettle,
  onOpenBudgetsTab,
  onOpenTransfersTab,
  onDeleteExpense,
  deletingExpenseId,
  onOpenSettleModal,
}: ActiveLedgerTabProps) {
  const { monthTotal, monthCount } = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const monthExpenses = expenses.filter((e) => {
      const d = new Date(e.createdAt);
      return d.getMonth() === curMonth && d.getFullYear() === curYear;
    });
    const total = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    return { monthTotal: total, monthCount: monthExpenses.length };
  }, [expenses]);

  const isOwed = netBalance > 0.005;
  const isOwing = netBalance < -0.005;
  const balanceLabel = isOwed ? 'You are owed' : isOwing ? 'You owe' : 'All settled';
  const formattedBalance = formatCurrency(Math.abs(netBalance));

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in duration-300">
      {/* 1. Stitch Variant C: 3-Column Overview Strip */}
      <section aria-label="Expenses overview" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Net Balance */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">{balanceLabel}</span>
            <p
              className={`font-display text-2xl sm:text-3xl font-semibold tabular-nums ${
                isOwed ? 'text-primary' : isOwing ? 'text-destructive' : 'text-foreground'
              }`}
            >
              {formattedBalance}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
            <span className="text-xs text-muted-foreground">
              {hasPendingDebts ? 'Balance ready to settle' : 'No pending dues'}
            </span>
            {hasPendingDebts && (
              <Button
                type="button"
                size="sm"
                onClick={onQuickSettle}
                className="rm-press min-h-11 px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
              >
                Settle debts
              </Button>
            )}
          </div>
        </div>

        {/* Card 2: House spend this month */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              House spend this month
            </span>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-foreground tabular-nums">
              {formatCurrency(monthTotal)}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
            <span className="text-xs text-muted-foreground tabular-nums truncate">
              Your 1/{Math.max(1, householdMembers.length)} share:{' '}
              {formatCurrency(monthTotal / Math.max(1, householdMembers.length))} ({monthCount})
            </span>
            {onOpenBudgetsTab && (
              <button
                type="button"
                onClick={onOpenBudgetsTab}
                className="rm-press min-h-11 px-2 -mr-2 rounded-lg text-xs font-semibold text-primary inline-flex items-center gap-1 hover:underline cursor-pointer shrink-0"
              >
                <span>View budgets</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Card 3: Suggested transfers */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between gap-3 min-w-0">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Suggested transfers</span>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-foreground tabular-nums">
              {pendingTransfersCount}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
            <span className="text-xs text-muted-foreground">
              {pendingTransfersCount === 0 ? 'All square' : 'Simplified routes'}
            </span>
            {onOpenTransfersTab && (
              <button
                type="button"
                onClick={onOpenTransfersTab}
                className="rm-press min-h-11 px-2 -mr-2 rounded-lg text-xs font-semibold text-primary inline-flex items-center gap-1 hover:underline cursor-pointer shrink-0"
              >
                <span>Review routes</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. Stitch Expenses Variant C: 8/4 Split (Log & Ledger Left | Standings & Ceiling Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-6">
          <QuickSplitDock
            householdId={householdId}
            householdMembers={householdMembers}
            currentUserId={currentUserId}
          />

          <SharedActivityLedger
            expenses={expenses}
            currentUserId={currentUserId}
            onDeleteExpense={onDeleteExpense}
            deletingExpenseId={deletingExpenseId}
          />
        </div>

        <aside className="lg:col-span-4 min-w-0 space-y-6">
          <FlatmateStandingsCard
            balances={balances}
            householdMembers={householdMembers}
            currentUserId={currentUserId}
            onOpenSettleModal={onOpenSettleModal}
          />

          <MonthlySharedCeilingCard
            expenses={expenses}
            monthlyCommunalBudget={monthlyCommunalBudget}
          />
        </aside>
      </div>
    </div>
  );
}
