import { Banknote, Building2, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import useHousehold from '@/hooks/useHousehold';
import { useCreateSettlementMutation } from '@/hooks/queries/useExpenseQueries';
import { PaymentLinkActions } from '@/components/expenses/PaymentLinkActions';
import { formatCurrency } from '@/utils/utils';
import type { UserPaymentHandles } from '@/types/householdTypes';

interface SettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipientName?: string;
  recipientSubtext?: string;
  amount?: number;
  paymentMethod?: string;
  fromUserId?: string;
  toUserId?: string;
  recipientPaymentHandles?: UserPaymentHandles;
  currency?: string;
}

export function SettlementModal({
  isOpen,
  onClose,
  recipientName = '',
  recipientSubtext = '',
  amount = 0,
  paymentMethod = 'Off-app payment',
  fromUserId,
  toUserId,
  recipientPaymentHandles,
  currency,
}: SettlementModalProps) {
  const { activeHouseholdId, householdMembers } = useHousehold();
  const resolvedCurrency =
    currency ||
    (typeof window !== 'undefined' ? localStorage.getItem('roommate_currency') || 'USD' : 'USD');
  const displayName = recipientName.trim() || 'Roommate';
  const formattedAmount = formatCurrency(amount);
  const resolvedPaymentHandles =
    recipientPaymentHandles ||
    householdMembers.find((member) => member.userId === toUserId)?.user?.paymentHandles;
  const createSettlementMutation = useCreateSettlementMutation();

  const handleConfirm = async () => {
    if (
      activeHouseholdId &&
      fromUserId &&
      toUserId &&
      recipientName.trim() &&
      Number.isFinite(amount) &&
      amount > 0
    ) {
      try {
        await createSettlementMutation.mutateAsync({
          householdId: activeHouseholdId,
          fromUserId,
          toUserId,
          amount,
        });
        onClose();
        toast.success(`Recorded ${formattedAmount} payment with ${displayName}.`, {
          icon: <CheckCircle2 className="w-4 h-4 text-primary" />,
        });
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        toast.error(err?.response?.data?.message || 'Failed to record settlement');
      }
    } else {
      toast.error('Unable to record settlement. Check the recipient and amount.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md w-full bg-card text-foreground rounded-xl p-6 border-border shadow-none max-h-[90vh] overflow-y-auto overflow-x-hidden">
        {/* Header */}
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border/60 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="font-display font-semibold text-base text-foreground tracking-tight truncate">
                Settle with {displayName}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground truncate">
                Record an off-app payment in the ledger
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Transfer Breakdown Card */}
        <Card className="rounded-xl bg-surface-container border-border shadow-none p-0 gap-0 min-w-0">
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between items-center text-xs gap-3">
              <span className="text-muted-foreground font-medium">Recipient</span>
              <span className="font-semibold text-foreground text-right truncate">
                {displayName}
                {recipientSubtext ? (
                  <span className="font-normal text-muted-foreground"> ({recipientSubtext})</span>
                ) : null}
              </span>
            </div>

            <Separator className="bg-border/60" />

            <div className="flex justify-between items-center text-xs gap-3">
              <span className="text-muted-foreground font-medium">Amount to record</span>
              <span className="font-display font-semibold text-primary text-lg tabular-nums">
                {formattedAmount}
              </span>
            </div>

            <Separator className="bg-border/60" />

            <div className="flex justify-between items-center text-xs gap-3">
              <span className="text-muted-foreground font-medium">Method</span>
              <span className="font-medium text-foreground flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                <span>{paymentMethod}</span>
              </span>
            </div>
          </CardContent>
        </Card>

        <PaymentLinkActions
          handles={resolvedPaymentHandles}
          amount={amount}
          currency={resolvedCurrency}
          recipientName={displayName}
        />

        {/* Action Controls */}
        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="min-h-11 px-4 rounded-lg font-medium text-sm border-border bg-surface-container hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handleConfirm}
            disabled={
              createSettlementMutation.isPending ||
              !activeHouseholdId ||
              !fromUserId ||
              !toUserId ||
              !recipientName.trim() ||
              !Number.isFinite(amount) ||
              amount <= 0
            }
            className="flex-1 min-h-11 px-4 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {createSettlementMutation.isPending ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
            ) : null}
            <span>Mark paid · {formattedAmount}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default SettlementModal;
