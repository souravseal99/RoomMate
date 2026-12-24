import { ArrowRight, CheckCircle2, Zap } from 'lucide-react';
import type { OptimizedSettlement } from '@/types/expenseTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/utils';

interface DebtMinimizationGraphCardProps {
  settlements: OptimizedSettlement[];
  currentUserId: string;
  onSettle: (target: {
    fromUserId: string;
    fromName: string;
    toUserId: string;
    toName: string;
    amount: number;
  }) => void;
}

export function DebtMinimizationGraphCard({
  settlements,
  currentUserId,
  onSettle,
}: DebtMinimizationGraphCardProps) {
  const optimalHops = settlements.length;

  return (
    <Card className="@container bg-card rounded-2xl shadow-xs p-5 sm:p-6 border-border gap-4">
      <CardHeader className="p-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/40 space-y-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <CardTitle className="font-display font-extrabold text-lg text-foreground">
            <h2>Debt Minimization Graph</h2>
          </CardTitle>
          <Badge
            variant="outline"
            className="px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary font-mono text-[10px] font-bold border-primary/25 tabular-nums"
          >
            Optimal {optimalHops} {optimalHops === 1 ? 'Hop' : 'Hops'}
          </Badge>
        </div>
        <span className="text-xs text-muted-foreground font-mono tabular-nums">
          {optimalHops === 0
            ? 'All pairwise debts resolved'
            : `All pairwise debts reduced to ${optimalHops} direct ${optimalHops === 1 ? 'path' : 'paths'}`}
        </span>
      </CardHeader>

      {/* Path List */}
      <CardContent className="p-0">
        {settlements.length === 0 ? (
          <div className="py-8 px-4 text-center rounded-xl bg-surface-container/60 border border-dashed border-border/70 flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-bold text-foreground font-display">All Debts Settled</p>
            <p className="text-xs text-muted-foreground max-w-sm">
              Zero payback transfers are needed right now. New shared bills will automatically
              compute the fewest direct routes.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {settlements.map((s, idx) => {
              const isDebtor = s.fromUserId === currentUserId;
              const isCreditor = s.toUserId === currentUserId;

              return (
                <div
                  key={`${s.fromUserId}-${s.toUserId}-${idx}`}
                  className="py-3.5 px-2 flex flex-col @lg:flex-row @lg:items-center justify-between gap-3 hover:bg-surface-container/60 rounded-xl transition-colors"
                >
                  {/* Left: Direction flow & avatars */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center -space-x-2 shrink-0" aria-hidden="true">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center shadow-xs border-2 border-card">
                        {(s.fromName?.[0] || 'U').toUpperCase()}
                      </div>
                      <div className="w-8 h-8 rounded-full bg-surface-container-high text-foreground font-bold text-xs flex items-center justify-center shadow-xs border-2 border-card">
                        {(s.toName?.[0] || 'U').toUpperCase()}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-xs sm:text-sm text-foreground">
                        <span className="truncate">{isDebtor ? 'You' : s.fromName}</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{isCreditor ? 'You' : s.toName}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        Direct debt simplification route
                      </p>
                    </div>
                  </div>

                  {/* Right: Amount & Settle Action */}
                  <div className="flex items-center justify-between @lg:justify-end gap-4 pl-11 @lg:pl-0">
                    <div className="text-left @lg:text-right">
                      <div
                        className={`font-mono font-extrabold text-base tabular-nums ${
                          isDebtor
                            ? 'text-destructive'
                            : isCreditor
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-foreground'
                        }`}
                      >
                        {isDebtor
                          ? `-${formatCurrency(s.amount)}`
                          : isCreditor
                            ? `+${formatCurrency(s.amount)}`
                            : formatCurrency(s.amount)}
                      </div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                        {isDebtor ? 'You Owe' : isCreditor ? 'Owed to You' : 'Flatmate Debt'}
                      </span>
                    </div>

                    <Button
                      type="button"
                      onClick={() =>
                        onSettle({
                          fromUserId: s.fromUserId,
                          fromName: s.fromName,
                          toUserId: s.toUserId,
                          toName: s.toName,
                          amount: s.amount,
                        })
                      }
                      className={`px-3.5 min-h-[44px] rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer motion-safe:active:scale-95 shrink-0 ${
                        isDebtor
                          ? 'bg-primary hover:bg-primary/90 text-primary-foreground border-b-2 border-primary-fixed-dim'
                          : 'bg-surface-container hover:bg-surface-container-high text-foreground border border-border/60'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isDebtor ? 'Settle Now' : 'Record Paid'}</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default DebtMinimizationGraphCard;
