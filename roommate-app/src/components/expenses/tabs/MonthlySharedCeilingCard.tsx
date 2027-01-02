import { SunMedium } from 'lucide-react';
import type { ExpenseResponse } from '@/types/expenseTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatCurrency } from '@/utils/utils';

interface MonthlySharedCeilingCardProps {
  expenses: ExpenseResponse[];
  monthlyCommunalBudget?: number;
}

export function MonthlySharedCeilingCard({
  expenses,
  monthlyCommunalBudget,
}: MonthlySharedCeilingCardProps) {
  // Derive category totals dynamically from live expenses
  const totalSpent = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const displayTotal = totalSpent;
  const budgetCap = monthlyCommunalBudget && monthlyCommunalBudget > 0 ? monthlyCommunalBudget : 0;
  const remaining = Math.max(0, budgetCap - displayTotal);
  const percentage =
    budgetCap > 0 ? Math.min(100, Math.round((displayTotal / budgetCap) * 100)) : 0;

  // Compute breakdown proportions
  const groceriesTotal = expenses
    .filter(
      (e) =>
        (e.category || '').toLowerCase().includes('groc') ||
        e.description.toLowerCase().includes('grocer') ||
        e.description.toLowerCase().includes('food') ||
        e.description.toLowerCase().includes('trader')
    )
    .reduce((acc, curr) => acc + curr.amount, 0);

  const utilitiesTotal = expenses
    .filter(
      (e) =>
        (e.category || '').toLowerCase().includes('util') ||
        e.description.toLowerCase().includes('util') ||
        e.description.toLowerCase().includes('wi-fi') ||
        e.description.toLowerCase().includes('coned') ||
        e.description.toLowerCase().includes('electric')
    )
    .reduce((acc, curr) => acc + curr.amount, 0);

  const suppliesTotal = expenses
    .filter(
      (e) =>
        (e.category || '').toLowerCase().includes('suppl') ||
        (e.category || '').toLowerCase().includes('clean') ||
        e.description.toLowerCase().includes('supply') ||
        e.description.toLowerCase().includes('clean') ||
        e.description.toLowerCase().includes('coffee')
    )
    .reduce((acc, curr) => acc + curr.amount, 0);

  const totalShare = displayTotal > 0 ? displayTotal : 1;
  const grocWidth =
    budgetCap > 0
      ? Math.min(60, Math.round((groceriesTotal / budgetCap) * 100))
      : displayTotal > 0
        ? Math.round((groceriesTotal / totalShare) * 100)
        : 0;
  const utilWidth =
    budgetCap > 0
      ? Math.min(30, Math.round((utilitiesTotal / budgetCap) * 100))
      : displayTotal > 0
        ? Math.round((utilitiesTotal / totalShare) * 100)
        : 0;
  const suppWidth =
    budgetCap > 0
      ? Math.min(20, Math.round((suppliesTotal / budgetCap) * 100))
      : displayTotal > 0
        ? Math.round((suppliesTotal / totalShare) * 100)
        : 0;

  return (
    <Card className="@container bg-card rounded-xl shadow-none p-5 border border-border flex flex-col justify-between gap-4 h-full">
      <CardHeader className="p-0 space-y-0 flex flex-row items-center justify-between pb-2 border-b border-border/60">
        <CardTitle className="font-display font-semibold text-base text-foreground">
          <h2>Monthly ceiling</h2>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-4">
        {/* Spend Metrics */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display font-semibold text-2xl text-foreground tabular-nums">
              {formatCurrency(displayTotal)}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {budgetCap > 0
                ? `/ ${formatCurrency(budgetCap, undefined, 0)} cap (${percentage}%)`
                : 'total tracked'}
            </span>
          </div>
          <span
            className={`text-xs font-semibold tabular-nums ${
              budgetCap > 0 ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            {budgetCap > 0 ? `${formatCurrency(remaining, undefined, 0)} left` : 'No cap set'}
          </span>
        </div>

        {/* Multi-segment Progress Bar */}
        <div
          role="progressbar"
          aria-label="Monthly shared spending breakdown"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={budgetCap > 0 ? percentage : displayTotal > 0 ? 100 : 0}
          className="w-full h-2.5 bg-surface-container-high rounded-full overflow-hidden flex gap-0.5"
        >
          <div
            className="bg-primary h-full rounded-l-full motion-safe:transition-[width]"
            style={{ width: `${grocWidth}%` }}
            title={`Groceries: ${formatCurrency(groceriesTotal)}`}
          />
          <div
            className="bg-secondary h-full motion-safe:transition-[width]"
            style={{ width: `${utilWidth}%` }}
            title={`Utilities: ${formatCurrency(utilitiesTotal)}`}
          />
          <div
            className="bg-primary/50 h-full rounded-r-full motion-safe:transition-[width]"
            style={{ width: `${suppWidth}%` }}
            title={`Supplies: ${formatCurrency(suppliesTotal)}`}
          />
        </div>

        {/* Category Legend */}
        <div className="grid grid-cols-1 @sm:grid-cols-3 gap-2 pt-1 text-xs text-muted-foreground font-medium tabular-nums">
          <div className="flex items-center gap-1.5 truncate">
            <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
            <span className="truncate">Food {formatCurrency(groceriesTotal)}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary shrink-0" aria-hidden="true" />
            <span className="truncate">Power {formatCurrency(utilitiesTotal)}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <span className="w-2.5 h-2.5 rounded-full bg-primary/50 shrink-0" aria-hidden="true" />
            <span className="truncate">Supply {formatCurrency(suppliesTotal)}</span>
          </div>
        </div>

        {/* Honest Weekly Check-in Notice */}
        <div className="p-3 bg-surface-container rounded-lg border border-border flex items-center gap-2.5">
          <SunMedium className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <p className="text-xs text-muted-foreground leading-snug">
            <strong className="font-semibold text-foreground">Sunday Square-Up:</strong> Use the
            check-in button above to review open balances with your flatmates.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default MonthlySharedCeilingCard;
