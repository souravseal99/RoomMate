import { useMemo } from 'react';
import { ArrowRight, Building2, Zap, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatCurrency } from '@/utils/utils';
import useHousehold from '@/hooks/useHousehold';
import { useSendPaymentNudgeMutation } from '@/hooks/queries/useNotificationQueries';
import type { BalanceEntry, OptimizedSettlement, RecentBill } from '@/types/expenseTypes';

interface OdometerBalanceCardProps {
  expensesAmount?: number;
  onOpenSettleModal?: (recipient?: { name: string; amount: number; toUserId?: string }) => void;
  balances?: BalanceEntry[];
  settlements?: OptimizedSettlement[];
  recentBills?: RecentBill[];
  budgetSpent?: number;
  budgetTotal?: number;
}

export function OdometerBalanceCard({
  balances = [],
  recentBills = [],
  budgetSpent = 0,
  budgetTotal = 0,
}: OdometerBalanceCardProps) {
  const navigate = useNavigate();
  const { activeHouseholdId } = useHousehold();
  const paymentNudgeMutation = useSendPaymentNudgeMutation();

  // Active Billing Cycle & Formatted Current Date (e.g. "1st Nov(11), 26" & "Nov 1 - 30 Cycle")
  const billingCycle = useMemo(() => {
    const now = new Date();
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const month = monthNames[now.getMonth()];
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    const day = now.getDate();
    const getOrdinalSuffix = (d: number) => {
      if (d >= 11 && d <= 13) return 'th';
      switch (d % 10) {
        case 1:
          return 'st';
        case 2:
          return 'nd';
        case 3:
          return 'rd';
        default:
          return 'th';
      }
    };

    const currentDate = `${day}${getOrdinalSuffix(day)} ${month}(${now.getMonth() + 1}), ${String(now.getFullYear()).slice(-2)}`;

    return {
      currentDate,
      range: `${month} 1 - ${lastDay} Cycle`,
    };
  }, []);

  const currentMonthName = useMemo(() => {
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return monthNames[new Date().getMonth()].toUpperCase();
  }, []);

  const handleNudge = (recipientId: string, name: string, amount: number) => {
    if (!activeHouseholdId || !recipientId) return;
    paymentNudgeMutation.mutate({
      householdId: activeHouseholdId,
      recipientId,
      recipientName: name,
      amount: Math.abs(amount),
    });
  };

  const budgetPercent =
    budgetTotal > 0 ? Math.min(Math.round(((budgetSpent || 0) / budgetTotal) * 100), 100) : 0;

  // Consolidated Flatmates list directly from database balances
  const flatmatesList = useMemo(() => {
    return balances.map((b) => ({
      userId: b.userId,
      name: b.name || 'Roommate',
      initial: (b.name || 'R').charAt(0).toUpperCase(),
      balance: b.balance,
    }));
  }, [balances]);

  return (
    <Card
      aria-label="Active House Ledger & Financial Clarity"
      className="rounded-xl p-5 border border-border shadow-none flex flex-col gap-4 bg-card select-none"
    >
      {/* 1. Top Header */}
      <CardHeader className="p-0 flex flex-row items-center justify-between border-b border-border pb-3 space-y-0 gap-2">
        <CardTitle>
          <h2 className="text-base font-semibold tracking-tight text-foreground truncate">
            House Ledger
          </h2>
        </CardTitle>
        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
          {billingCycle.currentDate}
        </span>
      </CardHeader>

      <CardContent className="p-0 space-y-4">
        {/* 2. BALANCES (hairline list, zero nested cards) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Balances</span>
            {flatmatesList.length > 0 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {flatmatesList.length} {flatmatesList.length === 1 ? 'member' : 'members'}
              </span>
            )}
          </div>

          {flatmatesList.length === 0 ? (
            <div className="py-5 px-4 text-center rounded-lg border border-dashed border-border">
              <p className="text-sm font-medium text-foreground">No roommate balances yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Share your household invite code or log an expense to begin splitting.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border" aria-label="Roommate balances">
              {flatmatesList.map((entry) => {
                const isCredit = entry.balance > 0.005;
                const isOwes = entry.balance < -0.005;
                const isZero = !isCredit && !isOwes;
                const statusLabel = isZero ? 'Settled' : isCredit ? 'Is owed' : 'Owes';
                const formatted = isZero
                  ? formatCurrency(0)
                  : `${isCredit ? '+' : '-'}${formatCurrency(Math.abs(entry.balance))}`;

                return (
                  <li
                    key={entry.userId || entry.name}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="w-8 h-8 rounded-full bg-surface-container text-foreground border border-border shrink-0">
                        <AvatarFallback className="rounded-full text-xs font-semibold bg-transparent">
                          {entry.initial}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {entry.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{statusLabel}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          isZero
                            ? 'text-muted-foreground'
                            : isOwes
                              ? 'text-destructive'
                              : 'text-primary'
                        }`}
                      >
                        {formatted}
                      </span>

                      {isOwes && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={paymentNudgeMutation.isPending}
                          onClick={() => handleNudge(entry.userId, entry.name, entry.balance)}
                          className="rm-press min-h-11 px-3 rounded-lg bg-card hover:bg-surface-container border border-border text-foreground font-medium text-xs inline-flex items-center gap-1.5 shadow-none cursor-pointer"
                        >
                          <Bell className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                          <span>Nudge</span>
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* 3. UPCOMING SHARED BILLS */}
        <div className="space-y-2 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Recent shared bills</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {recentBills.length > 0 ? `Latest ${recentBills.length}` : ''}
            </span>
          </div>

          <div className="flex flex-col">
            {recentBills.length === 0 ? (
              <div className="py-4 px-3 text-center rounded-lg bg-muted/15 border border-dashed border-border/70 my-1">
                <p className="text-xs text-muted-foreground font-sans">
                  No shared bills logged for this cycle yet
                </p>
              </div>
            ) : (
              recentBills.map((bill, idx) => (
                <div key={bill.id || idx}>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-xs">
                        {bill.description.toLowerCase().includes('electric') ||
                        bill.description.toLowerCase().includes('util') ? (
                          <Zap className="w-4 h-4 fill-current" />
                        ) : (
                          <Building2 className="w-4 h-4 stroke-[2.2]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-xs sm:text-[13px] text-foreground leading-none tracking-tight font-sans">
                            {bill.description}
                          </p>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-medium font-sans">
                            <span className="w-3.5 h-3.5 rounded-full bg-primary text-primary-foreground text-[8px] font-bold flex items-center justify-center">
                              {bill.payerInitial}
                            </span>
                            <span>{bill.payerName} (Payer)</span>
                          </span>
                        </div>
                        <p className="text-muted-foreground text-xs mt-1 font-sans">
                          Auto-split {bill.splitCount} ways
                          {bill.createdAt
                            ? ` · ${new Date(bill.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right shrink-0 pl-10 sm:pl-0 flex sm:block items-baseline gap-2">
                      <span className="font-mono font-bold text-foreground text-xs sm:text-[13px] block tabular-nums">
                        {formatCurrency(bill.userShare)}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground block tabular-nums">
                        {formatCurrency(bill.totalAmount)} total
                      </span>
                    </div>
                  </div>
                  {idx < recentBills.length - 1 && <Separator className="bg-border/60" />}
                </div>
              ))
            )}
          </div>
        </div>

        {/* 4. HOUSEHOLD BUDGET PROGRESS */}
        <div className="pt-3 border-t border-border flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-xs font-semibold text-muted-foreground">
              {currentMonthName} budget
            </span>
            {budgetTotal > 0 ? (
              <span className="font-semibold text-foreground tabular-nums text-xs">
                {formatCurrency(budgetSpent)}{' '}
                <span className="text-muted-foreground font-normal">
                  / {formatCurrency(budgetTotal)} spent
                </span>{' '}
                <span className="text-primary font-semibold">({budgetPercent}%)</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                No budget set · Configure
              </button>
            )}
          </div>
          {budgetTotal > 0 && (
            <div
              role="progressbar"
              aria-valuenow={budgetPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Household monthly budget progress"
              className="w-full h-2 rounded-full bg-surface-container overflow-hidden flex"
            >
              <div
                className="h-full bg-primary rounded-full motion-safe:transition-[width] motion-safe:duration-300"
                style={{ width: `${budgetPercent}%` }}
              />
            </div>
          )}
        </div>
      </CardContent>

      {/* 5. FOOTER LINK & CYCLE NOTE */}
      <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 font-mono border-t border-border/60">
        <span className="text-[11px] text-muted-foreground font-mono">{billingCycle.range}</span>
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate('/expenses')}
          className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-primary hover:bg-surface-container text-xs px-2 h-auto min-h-11 rounded-lg cursor-pointer"
        >
          <span>
            Full Expense History{recentBills.length > 0 ? ` (${recentBills.length})` : ''}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </Card>
  );
}

export default OdometerBalanceCard;
