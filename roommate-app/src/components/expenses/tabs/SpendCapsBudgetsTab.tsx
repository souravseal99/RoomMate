import { AlertTriangle, SunMedium, ArrowUpRight } from 'lucide-react';
import type { ExpenseResponse } from '@/types/expenseTypes';
import type { HouseholdMember, HouseholdSettings } from '@/types/householdTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/utils';

interface SpendCapsBudgetsTabProps {
  expenses: ExpenseResponse[];
  householdMembers: HouseholdMember[];
  householdSettings?: HouseholdSettings;
  onOpenSundaySquareUp: () => void;
}

export function SpendCapsBudgetsTab({
  expenses,
  householdMembers,
  householdSettings,
  onOpenSundaySquareUp,
}: SpendCapsBudgetsTabProps) {
  const memberCount = Math.max(1, householdMembers.length);

  // Dynamic budget calculations
  const totalSpent = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const perTenantShare = totalSpent / memberCount;

  const configuredBudget = householdSettings?.monthlyCommunalBudget;
  const totalBudgetCap = configuredBudget && configuredBudget > 0 ? configuredBudget : 0;
  const utilizationPercentage =
    totalBudgetCap > 0 ? Math.min(100, Math.round((totalSpent / totalBudgetCap) * 100)) : 0;
  const bufferRemaining = Math.max(0, totalBudgetCap - totalSpent);

  type BudgetBucketKey = 'groceries' | 'utilities' | 'supplies' | 'takeout' | 'other';

  const classifyExpenseBucket = (expense: ExpenseResponse): BudgetBucketKey => {
    const category = (expense.category || '').trim().toLowerCase();
    const description = (expense.description || '').toLowerCase();

    // 1. Authoritative category field first (mutually exclusive)
    if (category === 'groceries' || category.includes('groc')) return 'groceries';
    if (category === 'utilities' || category.includes('util')) return 'utilities';
    if (
      category === 'supplies' ||
      category === 'cleaning' ||
      category.includes('suppl') ||
      category.includes('clean')
    ) {
      return 'supplies';
    }
    if (category === 'takeout' || category.includes('takeout')) return 'takeout';

    // 2. Fallback to description keywords only when category is absent/unrecognized
    if (
      description.includes('takeout') ||
      description.includes('pizza') ||
      description.includes('burger')
    ) {
      return 'takeout';
    }
    if (
      /\b(grocer\w*|food|trader|milk|bread|egg\w*|vegg?\w*|fruit\w*|butter|cheese|rice|dal|oil|tea|coffee|oat\w*|dairy|meat|chicken|produce|mart|store|pantry)\b/.test(
        description
      )
    ) {
      return 'groceries';
    }
    if (
      description.includes('util') ||
      description.includes('wi-fi') ||
      description.includes('wifi') ||
      description.includes('electric') ||
      description.includes('gas')
    ) {
      return 'utilities';
    }
    if (description.includes('supply') || description.includes('clean')) {
      return 'supplies';
    }

    return 'other';
  };

  // Accumulate each expense into exactly one bucket so category totals always sum to totalSpent
  const bucketTotals = expenses.reduce<Record<BudgetBucketKey, number>>(
    (acc, expense) => {
      const bucket = classifyExpenseBucket(expense);
      acc[bucket] += expense.amount;
      return acc;
    },
    { groceries: 0, utilities: 0, supplies: 0, takeout: 0, other: 0 }
  );

  const budgetCategories = [
    {
      category: 'Food & Groceries',
      spent: bucketTotals.groceries,
      cap: Math.round(totalBudgetCap * 0.45),
      color: 'bg-primary',
    },
    {
      category: 'Power, Gas & Wi-Fi',
      spent: bucketTotals.utilities,
      cap: Math.round(totalBudgetCap * 0.25),
      color: 'bg-secondary',
    },
    {
      category: 'Communal Cleaning & Supplies',
      spent: bucketTotals.supplies,
      cap: Math.round(totalBudgetCap * 0.15),
      color: 'bg-amber-600',
    },
    {
      category: 'Takeout & Social Dining',
      spent: bucketTotals.takeout,
      cap: Math.round(totalBudgetCap * 0.15),
      color: 'bg-emerald-600',
    },
    ...(bucketTotals.other > 0
      ? [
          {
            category: 'Other / Uncategorized',
            spent: bucketTotals.other,
            cap: 0,
            color: 'bg-muted-foreground',
          },
        ]
      : []),
  ];

  const hasBudgetCap = totalBudgetCap > 0;

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in duration-300">
      {/* 1. Header Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-card rounded-2xl p-5 border-border shadow-xs gap-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold font-mono">
            Monthly Shared Outlay
          </span>
          <div className="font-display font-extrabold text-2xl text-foreground font-mono tabular-nums">
            {formatCurrency(totalSpent)}
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            Combined spend across {memberCount} {memberCount === 1 ? 'flatmate' : 'flatmates'}
          </span>
        </Card>

        <Card className="bg-card rounded-2xl p-5 border-border shadow-xs gap-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold font-mono">
            Fair Share Target
          </span>
          <div className="font-display font-extrabold text-2xl text-primary font-mono tabular-nums">
            {formatCurrency(perTenantShare)}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Per-tenant equalized domestic quota
          </span>
        </Card>

        <Card className="bg-card rounded-2xl p-5 border-border shadow-xs gap-1">
          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold font-mono">
            Cap Health
          </span>
          <div
            className={`font-display font-extrabold text-2xl font-mono tabular-nums ${
              !hasBudgetCap
                ? 'text-foreground'
                : utilizationPercentage >= 90
                  ? 'text-destructive'
                  : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {hasBudgetCap ? `${utilizationPercentage}% Utilized` : 'Not Set'}
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {hasBudgetCap
              ? `${formatCurrency(bufferRemaining)} buffer remaining in cycle`
              : 'Configure a monthly cap in Household Settings'}
          </span>
        </Card>
      </div>

      {/* 2. Category Budget Progress Meters */}
      <Card className="bg-card rounded-2xl p-5 sm:p-6 border-border shadow-xs gap-5">
        <CardHeader className="p-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/40 space-y-0">
          <div>
            <CardTitle className="font-display font-extrabold text-lg text-foreground">
              <h2>Category Spend Allocations</h2>
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Progress against monthly flatmate expenditure thresholds
            </p>
          </div>
          <Badge
            variant="outline"
            className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-surface-container border-border/50 text-foreground tabular-nums self-start sm:self-auto"
          >
            Cycle Cap: {hasBudgetCap ? formatCurrency(totalBudgetCap) : 'Not set'}
          </Badge>
        </CardHeader>

        <CardContent className="p-0 space-y-4">
          {budgetCategories.map((cat) => {
            const shareOfTotal =
              totalSpent > 0 ? Math.min(100, Math.round((cat.spent / totalSpent) * 100)) : 0;
            const percentage =
              cat.cap > 0 ? Math.min(100, Math.round((cat.spent / cat.cap) * 100)) : shareOfTotal;
            const isNearCap = hasBudgetCap && percentage >= 85;

            return (
              <div key={cat.category} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">{cat.category}</span>
                    {isNearCap && (
                      <Badge
                        variant="outline"
                        className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30 px-1.5 py-0.2 rounded"
                      >
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" /> 85%+ Target
                      </Badge>
                    )}
                  </div>
                  <div className="font-mono tabular-nums text-foreground font-bold">
                    {formatCurrency(cat.spent)}{' '}
                    <span className="text-muted-foreground font-normal">
                      {cat.cap > 0
                        ? `/ ${formatCurrency(cat.cap)} (${percentage}%)`
                        : `(${shareOfTotal}% of spend)`}
                    </span>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={`${cat.category} spending allocation`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentage}
                  className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden"
                >
                  <div
                    className={`${cat.color} h-full rounded-full motion-safe:transition-all`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* 3. Sunday Square-Up Protocol Card */}
      <Card className="bg-card rounded-2xl p-5 sm:p-6 border-border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <SunMedium className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-foreground font-display">
              Sunday Square-Up Protocol Active
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Every Sunday at 11:59 PM, all balanced ledger records are consolidated and archived to
              keep the active feed crisp and zero-friction.
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={onOpenSundaySquareUp}
          className="px-4 min-h-[44px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs shadow-sm border-b-2 border-primary-fixed-dim transition-all flex items-center gap-2 cursor-pointer motion-safe:active:scale-95 shrink-0"
        >
          <span>Trigger Early Square-Up</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </Button>
      </Card>
    </div>
  );
}

export default SpendCapsBudgetsTab;
