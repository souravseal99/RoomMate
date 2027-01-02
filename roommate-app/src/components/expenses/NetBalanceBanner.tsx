import { ArrowUpRight, ArrowDownLeft, Check, Wallet } from 'lucide-react';
import { formatCurrency } from '@/utils/utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface NetBalanceBannerProps {
  netBalance: number;
  onQuickSettle: () => void;
  hasPendingDebts: boolean;
}

export function NetBalanceBanner({
  netBalance,
  onQuickSettle,
  hasPendingDebts,
}: NetBalanceBannerProps) {
  const isPositive = netBalance > 0.01;
  const isNegative = netBalance < -0.01;

  return (
    <section aria-label="Personal Net Position" className="w-full">
      <Card className="bg-card rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-border shadow-none">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-surface-container border border-border flex items-center justify-center shrink-0">
            {isPositive ? (
              <ArrowUpRight className="w-5 h-5 text-primary" aria-hidden="true" />
            ) : isNegative ? (
              <ArrowDownLeft className="w-5 h-5 text-destructive" aria-hidden="true" />
            ) : (
              <Check className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
            )}
          </div>

          <div className="flex flex-col">
            <span className="text-xs font-medium text-muted-foreground">Net balance</span>
            <p
              className={`font-display text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${
                isPositive ? 'text-primary' : isNegative ? 'text-destructive' : 'text-foreground'
              }`}
            >
              {isPositive ? `+${formatCurrency(netBalance)}` : formatCurrency(netBalance)}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isPositive
                ? 'Owed to you'
                : isNegative
                  ? 'You owe flatmates'
                  : 'All settled up. No debts pending.'}
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={onQuickSettle}
          disabled={!hasPendingDebts}
          variant={hasPendingDebts ? 'default' : 'outline'}
          className={`rm-press w-full sm:w-auto min-h-11 px-5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-none ${
            hasPendingDebts
              ? 'bg-primary hover:opacity-90 text-primary-foreground'
              : 'bg-surface-container text-muted-foreground border-border'
          }`}
        >
          <Wallet className="w-4 h-4" aria-hidden="true" />
          <span>{hasPendingDebts ? 'Settle debts' : 'All square'}</span>
        </Button>
      </Card>
    </section>
  );
}

export default NetBalanceBanner;
