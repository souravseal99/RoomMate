import api from '@/api/axios';
import { useQuery } from '@tanstack/react-query';
import { useState, useId } from 'react';
import { CreditCard, ArrowRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateSettlementMutation } from '@/hooks/queries/useExpenseQueries';
import { toast } from 'sonner';
import type { HouseholdMember } from '@/types/householdTypes';
import type { OptimizedSettlement } from '@/types/expenseTypes';
import { PaymentLinkActions } from '@/components/expenses/PaymentLinkActions';

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  INR: '₹',
  EUR: '€',
  GBP: '£',
  CAD: 'C$',
  AUD: 'A$',
};

interface QuickSettleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  householdId: string;
  householdMembers: HouseholdMember[];
  currentUserId: string | null;
  initialSettlement?: {
    fromUserId: string;
    fromName: string;
    toUserId: string;
    toName: string;
    amount: number;
  } | null;
  pendingSettlements?: OptimizedSettlement[];
}

export function QuickSettleModal({
  open,
  onOpenChange,
  householdId,
  householdMembers,
  currentUserId,
  initialSettlement,
  pendingSettlements = [],
}: QuickSettleModalProps) {
  const createSettlementMutation = useCreateSettlementMutation();
  const paymentDirectoryQuery = useQuery({
    queryKey: ['payment-directory', householdId],
    enabled: open && Boolean(householdId),
    queryFn: async () => {
      const response = await api.get(`/payment-directory/${householdId}`);
      return (response.data?.entries ?? response.data?.data?.entries ?? []) as Array<{
        upiId: string;
        confirmed: boolean;
        member: { userId: string };
      }>;
    },
    staleTime: 15000,
  });

  const [fromUserId, setFromUserId] = useState<string>(currentUserId || '');
  const [toUserId, setToUserId] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);
  const [wasOpen, setWasOpen] = useState(open);

  const payeeSelectId = useId();
  const amountInputId = useId();

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      if (initialSettlement) {
        setFromUserId(initialSettlement.fromUserId || currentUserId || '');
        setToUserId(initialSettlement.toUserId);
        setAmount(initialSettlement.amount);
      } else if (pendingSettlements.length > 0) {
        const userDebt = pendingSettlements.find((s) => s.fromUserId === currentUserId);
        if (userDebt) {
          setFromUserId(userDebt.fromUserId);
          setToUserId(userDebt.toUserId);
          setAmount(userDebt.amount);
        } else {
          const firstOther = householdMembers.find(
            (m) => (m.userId || m.householdMemberId) !== currentUserId
          );
          setFromUserId(currentUserId || '');
          setToUserId(firstOther?.userId || firstOther?.householdMemberId || '');
          setAmount(0);
        }
      } else {
        setFromUserId(currentUserId || '');
        setToUserId('');
        setAmount(0);
      }
    }
  }

  const targetMember = householdMembers.find((m) => (m.userId || m.householdMemberId) === toUserId);
  const payeeName = targetMember?.user?.name || initialSettlement?.toName || 'Roommate';
  const confirmedPayeeHandle = paymentDirectoryQuery.data?.find(
    (entry) => entry.member.userId === toUserId && entry.confirmed
  );
  // TODO: Fall back to the browser's regional currency when no user preference is set.
  const currency =
    typeof window !== 'undefined' ? localStorage.getItem('roommate_currency') || 'USD' : 'USD';
  const currencySymbol = CURRENCY_SYMBOLS[currency] || currency;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedFromUserId = fromUserId || currentUserId;
    if (!householdId || !resolvedFromUserId || !toUserId || amount <= 0) {
      toast.error('Please specify a valid amount and recipient');
      return;
    }

    try {
      await createSettlementMutation.mutateAsync({
        fromUserId: resolvedFromUserId,
        toUserId: toUserId,
        householdId: householdId,
        amount: Number(amount),
      });

      toast.success(`Settlement recorded with ${payeeName}.`);
      onOpenChange(false);
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { message?: string } } };
      console.error('Failed to record settlement:', error);
      toast.error(axiosError?.response?.data?.message || 'Failed to record settlement');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card text-foreground border-border max-w-sm p-6 max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader className="border-b border-border/40 pb-3 min-w-0">
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary shrink-0" />
            <span>Settle Up Balance</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="min-w-0 w-full space-y-4 pt-1">
          {/* Transfer Visual Direction */}
          <div className="p-3.5 bg-surface-container rounded-xl flex items-center justify-between border border-border/60">
            <div className="text-center flex-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">From</span>
              <p className="text-xs font-bold text-foreground truncate">You</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
              <ArrowRight className="w-4 h-4" />
            </div>
            <div className="text-center flex-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">To</span>
              <p className="text-xs font-bold text-foreground truncate">{payeeName}</p>
            </div>
          </div>

          {/* Recipient Dropdown */}
          <div className="space-y-1.5">
            <Label
              htmlFor={payeeSelectId}
              className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
            >
              Pay Roommate
            </Label>
            <Select value={toUserId} onValueChange={(val) => setToUserId(val)}>
              <SelectTrigger
                id={payeeSelectId}
                className="w-full min-h-[44px] bg-surface-container-low border-input text-xs"
              >
                <SelectValue placeholder="Select roommate to pay" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
              >
                {householdMembers
                  .filter((m) => (m.userId || m.householdMemberId) !== currentUserId)
                  .map((member) => {
                    const mId = member.userId || member.householdMemberId;
                    return (
                      <SelectItem key={mId} value={mId} className="text-xs cursor-pointer">
                        {member.user?.name || 'Roommate'}
                      </SelectItem>
                    );
                  })}
              </SelectContent>
            </Select>
          </div>

          {/* Amount Field */}
          <div className="space-y-1.5">
            <Label
              htmlFor={amountInputId}
              className="text-xs font-bold uppercase tracking-wider text-muted-foreground"
            >
              Settlement Amount
            </Label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute left-3.5 top-2.5 text-lg font-bold text-muted-foreground font-mono"
              >
                {currencySymbol}
              </span>
              <Input
                id={amountInputId}
                name="amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount || ''}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="pl-8 text-base sm:text-xl font-extrabold font-mono tabular-nums bg-surface-container-low border-input text-foreground h-12 focus-visible:ring-primary"
                required
              />
            </div>
          </div>

          {paymentDirectoryQuery.isLoading && toUserId && (
            <p className="text-xs text-muted-foreground">Checking confirmed UPI details…</p>
          )}
          {toUserId && confirmedPayeeHandle && currency !== 'INR' && (
            <p className="text-[11px] text-muted-foreground">
              UPI payment links are available only when the display currency is INR.
            </p>
          )}
          {toUserId && !paymentDirectoryQuery.isLoading && !confirmedPayeeHandle && (
            <p className="text-[11px] text-muted-foreground">
              No confirmed UPI ID is available. You can still record the settlement manually.
            </p>
          )}
          <PaymentLinkActions
            handles={{
              upiId: paymentDirectoryQuery.isError ? undefined : confirmedPayeeHandle?.upiId,
              paypalUsername: targetMember?.user?.paymentHandles?.paypalUsername,
            }}
            amount={amount}
            currency={currency}
            recipientName={payeeName}
          />

          <DialogFooter className="pt-3 border-t border-border/40 flex-row gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-border text-foreground font-semibold text-xs min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createSettlementMutation.isPending || amount <= 0 || !toUserId}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs uppercase tracking-wider px-5 cursor-pointer shadow-xs motion-safe:active:scale-95 transition-all min-h-[44px]"
            >
              {createSettlementMutation.isPending
                ? 'Recording Settlement...'
                : 'Confirm & Record in Ledger'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
