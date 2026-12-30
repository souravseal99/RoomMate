import { ArrowRight, SunMedium } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface SundaySquareUpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  householdName: string;
  pendingCount?: number;
  onReviewBalances: () => void;
}

export function SundaySquareUpModal({
  open,
  onOpenChange,
  householdName,
  pendingCount,
  onReviewBalances,
}: SundaySquareUpModalProps) {
  const handleReview = () => {
    onOpenChange(false);
    onReviewBalances();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border border-border shadow-xl p-6 rounded-2xl select-none">
        <DialogHeader className="space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <SunMedium className="w-6 h-6 stroke-[2.2]" aria-hidden="true" />
          </div>
          <DialogTitle className="font-display font-extrabold text-xl text-foreground">
            Sunday Square-Up
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Review outstanding balances for{' '}
            <strong className="text-foreground">{householdName}</strong> before the new week.
          </DialogDescription>
        </DialogHeader>

        <div className="p-3.5 bg-surface-container rounded-xl border border-border space-y-2">
          <p className="font-bold text-sm text-foreground">
            {pendingCount === undefined
              ? 'Current balances unavailable'
              : pendingCount === 0
                ? 'All balances square'
                : `${pendingCount} pending flatmate ${pendingCount === 1 ? 'balance' : 'balances'}`}
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Review the payback routes and record payments you have actually made. Opening this
            reminder does not settle or archive any transactions.
          </p>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-h-[44px] rounded-xl text-xs font-semibold cursor-pointer"
          >
            Close
          </Button>

          <Button
            type="button"
            onClick={handleReview}
            className="min-h-[44px] rounded-xl text-xs font-bold cursor-pointer"
          >
            Review balances
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
