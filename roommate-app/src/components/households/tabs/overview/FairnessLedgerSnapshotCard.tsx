import { ArrowRight, Wallet } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

export interface OverviewSettlementItem {
  fromName?: string | null;
  toName?: string | null;
  toUserId?: string | null;
  amount: number;
}

export interface MemberOutlayEntry {
  householdMemberId: string;
  memberName: string;
  paidTotal: number;
  percentage: number;
  completedCount: number;
  color: string;
  isYou: boolean;
}

interface FairnessLedgerSnapshotCardProps {
  householdName: string;
  currencySymbol: string;
  userBalance: number;
  currentUserId?: string;
  currentUserName?: string | null;
  relevantSettlements: OverviewSettlementItem[];
  totalSpending: number;
  memberOutlays: MemberOutlayEntry[];
  onNavigateTab: (tab: string) => void;
  onOpenSettleModal?: () => void;
}

export function FairnessLedgerSnapshotCard({
  householdName,
  currencySymbol,
  userBalance,
  currentUserId,
  currentUserName,
  relevantSettlements,
  totalSpending,
  memberOutlays,
  onNavigateTab,
  onOpenSettleModal,
}: Readonly<FairnessLedgerSnapshotCardProps>) {
  const isNetCredit = userBalance > 0.01;
  const isNetDebt = userBalance < -0.01;

  return (
    <Card className="@container bg-card rounded-2xl p-5 sm:p-6 shadow-xs border-border flex flex-col gap-4">
      <CardHeader className="p-0 flex flex-row items-center justify-between gap-3 space-y-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-secondary/10 border border-secondary/20 text-secondary flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <CardTitle className="font-bold text-sm text-foreground font-display leading-tight">
              <h2>Fairness &amp; Ledger Snapshot</h2>
            </CardTitle>
            <p className="text-[11px] text-muted-foreground font-mono">Real-time domestic parity</p>
          </div>
        </div>
        <Badge
          variant="outline"
          className="px-2.5 py-1 rounded-full bg-primary/10 text-primary border-primary/25 font-mono text-[10px] font-bold uppercase shrink-0"
        >
          Current Cycle
        </Badge>
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-4">
        <div className="bg-surface-container p-4 rounded-xl flex flex-col @md:flex-row items-start @md:items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
              Your Personal Net Position
            </span>
            <div className="flex flex-wrap items-baseline gap-2 mt-1">
              <span
                className={`font-display font-extrabold text-2xl sm:text-3xl tracking-tight font-mono tabular-nums ${
                  isNetCredit
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : isNetDebt
                      ? 'text-destructive'
                      : 'text-foreground'
                }`}
              >
                {isNetCredit
                  ? `+${currencySymbol}${userBalance.toFixed(2)}`
                  : isNetDebt
                    ? `-${currencySymbol}${Math.abs(userBalance).toFixed(2)}`
                    : `${currencySymbol}0.00`}
              </span>
              <Badge
                variant="outline"
                className={`font-mono text-xs font-bold uppercase tracking-wide ${
                  isNetCredit
                    ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
                    : isNetDebt
                      ? 'text-destructive bg-destructive/10 border-destructive/25'
                      : 'text-muted-foreground bg-muted border-border'
                }`}
              >
                {isNetCredit ? 'Net in Credit' : isNetDebt ? 'Net in Debt' : 'Settled Up'}
              </Badge>
            </div>
            <span className="text-[11px] text-muted-foreground mt-0.5 font-mono">
              {isNetCredit
                ? 'You have covered more communal expenses and are owed funds.'
                : isNetDebt
                  ? 'You have pending shared expenses to reimburse.'
                  : 'Your balance with flatmates is currently fully resolved.'}
            </span>
          </div>
          <div className="flex flex-col gap-2 w-full @md:w-auto shrink-0">
            <Button
              type="button"
              onClick={onOpenSettleModal}
              className="bg-primary text-primary-foreground px-4 py-2 min-h-[44px] h-auto rounded-full font-bold text-xs shadow-xs hover:bg-primary/90 motion-safe:active:scale-95 transition-all text-center cursor-pointer border-b-2 border-primary-fixed-dim"
            >
              Settle Up
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigateTab('tab-fairness')}
              className="bg-surface-container-high text-foreground hover:bg-surface-container px-4 py-2 min-h-[44px] h-auto rounded-full font-semibold text-xs transition-all text-center cursor-pointer motion-safe:active:scale-95 border-border"
            >
              View Full Ledger
            </Button>
          </div>
        </div>

        {relevantSettlements.length > 0 ? (
          <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
            {relevantSettlements.map((settlement, idx) => {
              const isIncoming =
                (currentUserId && settlement.toUserId === currentUserId) ||
                (currentUserName &&
                  settlement.toName?.toLowerCase() === currentUserName.toLowerCase());

              return (
                <div
                  key={`${settlement.fromName}-${settlement.toName}-${idx}`}
                  className="bg-surface-container-low p-3.5 rounded-xl border border-border flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-bold text-foreground truncate">
                      {isIncoming ? settlement.fromName : settlement.toName}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        isIncoming ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'
                      }`}
                    >
                      {isIncoming ? '+' : '-'}
                      {currencySymbol}
                      {settlement.amount.toFixed(2)}
                    </span>
                  </div>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    {isIncoming
                      ? `${settlement.fromName} owes you`
                      : `You owe ${settlement.toName}`}
                  </span>
                  <span className="text-[9px] font-mono font-bold text-primary uppercase mt-1 inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
                    Active calculation
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-surface-container-low p-3.5 rounded-xl border border-border text-center text-xs text-muted-foreground font-mono">
            No individual peer debts pending.
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-bold text-xs text-foreground font-display">
                Monthly Communal Outlay
              </span>
              <p className="text-[10px] text-muted-foreground font-mono tabular-nums">
                Total tracked: {currencySymbol}
                {totalSpending.toFixed(2)}
              </p>
            </div>
            <span className="font-mono font-bold text-base text-foreground tabular-nums">
              {currencySymbol}
              {totalSpending.toFixed(2)}
            </span>
          </div>

          <div className="space-y-2 pt-1">
            {memberOutlays.length > 0 ? (
              memberOutlays.map((entry) => (
                <div key={entry.householdMemberId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${entry.color} shrink-0`}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-foreground truncate">
                        {entry.memberName} {entry.isYou ? '(You)' : ''}
                      </span>
                      <span className="text-muted-foreground text-[10px] font-mono shrink-0 tabular-nums">
                        • {entry.completedCount} chore{entry.completedCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-foreground shrink-0 tabular-nums">
                      {currencySymbol}
                      {entry.paidTotal.toFixed(2)} ({entry.percentage}%)
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${entry.memberName} communal spending share`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={entry.percentage}
                    className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden"
                  >
                    <div
                      className={`h-full rounded-full ${entry.color} motion-safe:transition-all`}
                      style={{ width: `${Math.max(2, entry.percentage)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground font-mono">
                No flatmate telemetry available.
              </p>
            )}
          </div>
        </div>

        <Separator className="bg-border/60 my-1" />

        <div className="flex items-center justify-between gap-2 text-muted-foreground text-xs font-mono">
          <span className="truncate">Household: {householdName}</span>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onNavigateTab('tab-fairness')}
            className="text-primary hover:underline hover:bg-transparent font-bold inline-flex items-center gap-1 cursor-pointer min-h-[44px] px-2 h-auto shrink-0"
          >
            <span>Fairness Audit Log</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
