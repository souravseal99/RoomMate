[36;1mecho "===FORMAT_OUTPUT_START:roommate-app/src/pages/settings/Settings.tsx===" && cat "roommate-app/src/pages/settings/Settings.tsx" && echo "===FORMAT_OUTPUT_END:roommate-app/src/pages/settings/Settings.tsx==="[0m
[36;1mecho "===FORMAT_OUTPUT_START:roommate-app/src/utils/paymentLinks.ts===" && cat "roommate-app/src/utils/paymentLinks.ts" && echo "===FORMAT_OUTPUT_END:roommate-app/src/utils/paymentLinks.ts==="[0m
shell: /usr/bin/bash -e {0}
##[endgroup]
roommate-app/src/components/dashboard/SettlementModal.tsx 75ms
roommate-app/src/components/expenses/PaymentLinkActions.tsx 6ms
roommate-app/src/components/expenses/QuickSettleModal.tsx 25ms
roommate-app/src/pages/settings/Settings.tsx 50ms
roommate-app/src/utils/paymentLinks.ts 10ms
===FORMAT_OUTPUT_START:roommate-app/src/components/dashboard/SettlementModal.tsx===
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
  recipientName = 'Alex Chen',
  recipientSubtext = 'Downtown #4B',
  amount = 15.0,
  paymentMethod = 'Default House Checking',
  fromUserId,
  toUserId,
  recipientPaymentHandles,
  currency,
}: SettlementModalProps) {
  const { activeHouseholdId, householdMembers } = useHousehold();
  const resolvedCurrency =
    currency ||
    (typeof window !== 'undefined' ? localStorage.getItem('roommate_currency') || 'USD' : 'USD');
  const formattedAmount = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: resolvedCurrency,
  }).format(amount);
  const resolvedPaymentHandles =
    recipientPaymentHandles ||
    householdMembers.find((member) => member.userId === toUserId)?.user?.paymentHandles;
  const createSettlementMutation = useCreateSettlementMutation();

  const handleConfirm = async () => {
    if (activeHouseholdId && fromUserId && toUserId && Number.isFinite(amount) && amount > 0) {
      try {
        await createSettlementMutation.mutateAsync({
          householdId: activeHouseholdId,
          fromUserId,
          toUserId,
          amount,
        });
        onClose();
        toast.success(`Settled ${formattedAmount} with ${recipientName}! Ledger updated.`, {
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
        });
      } catch (error: any) {
        toast.error(error?.response?.data?.message || 'Failed to record settlement');
      }
    } else {
      toast.error('Unable to record settlement. Check the recipient and amount.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md w-full bg-card text-foreground rounded-2xl p-6 border-border shadow-2xl">
        {/* Header */}
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
              <Banknote className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <DialogTitle className="font-bold text-base text-foreground tracking-tight">
                Settle with {recipientName}
              </DialogTitle>
              <DialogDescription className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">
                Direct Household Transfer
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Transfer Breakdown Card */}
        <Card className="rounded-xl bg-surface-container border-border/80 shadow-none">
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase font-mono">
                Recipient
              </span>
              <span className="font-bold text-foreground">
                {recipientName}{' '}
                <span className="font-normal text-muted-foreground">({recipientSubtext})</span>
              </span>
            </div>

            <Separator className="bg-border/40" />

            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase font-mono">
                Outstanding Tab
              </span>
              <span className="font-mono font-bold text-primary text-lg tabular-nums">
                ${formattedAmount}
              </span>
            </div>

            <Separator className="bg-border/40" />

            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase font-mono">
                Payment Method
              </span>
              <span className="font-semibold text-secondary flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>{paymentMethod}</span>
              </span>
            </div>
          </CardContent>
        </Card>

        <PaymentLinkActions
          handles={resolvedPaymentHandles}
          amount={amount}
          currency={resolvedCurrency}
          recipientName={recipientName}
        />

        {/* Action Controls */}
        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl font-semibold text-xs border-border bg-surface-container hover:bg-surface-container-high transition-all"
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
              !Number.isFinite(amount) ||
              amount <= 0
            }
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:bg-primary/90 transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {createSettlementMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : null}
            <span>Confirm &amp; Record {formattedAmount}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default SettlementModal;
===FORMAT_OUTPUT_END:roommate-app/src/components/dashboard/SettlementModal.tsx===
===FORMAT_OUTPUT_START:roommate-app/src/components/expenses/PaymentLinkActions.tsx===
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildPaymentLinks } from '@/utils/paymentLinks';
import type { PaymentHandles } from '@/utils/paymentLinks';

interface PaymentLinkActionsProps {
  handles?: PaymentHandles;
  amount: number;
  currency: string;
  recipientName: string;
}

export function PaymentLinkActions({
  handles,
  amount,
  currency,
  recipientName,
}: PaymentLinkActionsProps) {
  const links = buildPaymentLinks(handles, amount, currency, recipientName);

  if (links.length === 0) return null;

  return (
    <section
      className="space-y-2 rounded-xl border border-border/60 bg-surface-container-low p-3"
      aria-label="Quick payment options"
    >
      <p className="text-xs font-semibold text-foreground">Pay outside RoomMate</p>
      <div className="flex flex-wrap gap-2">
        {links.map((link) => (
          <Button
            key={link.provider}
            asChild
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[40px] text-xs"
          >
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
              <ExternalLink className="ml-1.5 h-3 w-3" />
            </a>
          </Button>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Payment links only open the selected provider. Revolut opens the recipient profile without a
        prefilled amount. Return here after paying and confirm the transfer to update the ledger.
      </p>
    </section>
  );
}
===FORMAT_OUTPUT_END:roommate-app/src/components/expenses/PaymentLinkActions.tsx===
===FORMAT_OUTPUT_START:roommate-app/src/components/expenses/QuickSettleModal.tsx===
import { useState, useEffect } from 'react';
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

  const [toUserId, setToUserId] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);

  useEffect(() => {
    if (open) {
      if (initialSettlement) {
        setToUserId(initialSettlement.toUserId);
        setAmount(initialSettlement.amount);
      } else if (pendingSettlements.length > 0) {
        // Default to first pending debt current user owes
        const userDebt = pendingSettlements.find((s) => s.fromUserId === currentUserId);
        if (userDebt) {
          setToUserId(userDebt.toUserId);
          setAmount(userDebt.amount);
        } else {
          const firstOther = householdMembers.find(
            (m) => (m.userId || m.householdMemberId) !== currentUserId
          );
          setToUserId(firstOther?.userId || firstOther?.householdMemberId || '');
          setAmount(0);
        }
      }
    }
  }, [open, initialSettlement, pendingSettlements, currentUserId, householdMembers]);

  const targetMember = householdMembers.find((m) => (m.userId || m.householdMemberId) === toUserId);
  const payeeName = targetMember?.user?.name || initialSettlement?.toName || 'Roommate';
  const currency =
    typeof window !== 'undefined' ? localStorage.getItem('roommate_currency') || 'USD' : 'USD';
  const currencySymbol = CURRENCY_SYMBOLS[currency] || currency;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!householdId || !currentUserId || !toUserId || amount <= 0) {
      toast.error('Please specify a valid amount and recipient');
      return;
    }

    try {
      await createSettlementMutation.mutateAsync({
        fromUserId: currentUserId,
        toUserId: toUserId,
        householdId: householdId,
        amount: Number(amount),
      });

      toast.success(`Settlement recorded! You and ${payeeName} are all square 🎉`);
      onOpenChange(false);
    } catch (error: any) {
      console.error('Failed to record settlement:', error);
      toast.error(error?.response?.data?.message || 'Failed to record settlement');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card text-foreground border-border max-w-sm p-6">
        <DialogHeader className="border-b border-border/40 pb-3">
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            Settle Up Balance
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="space-y-4 pt-1">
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
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Pay Roommate
            </Label>
            <Select value={toUserId} onValueChange={(val) => setToUserId(val)}>
              <SelectTrigger className="w-full bg-surface-container-low border-input text-xs">
                <SelectValue placeholder="Select roommate to pay" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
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
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Settlement Amount
            </Label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-lg font-bold text-muted-foreground font-mono">
                {currencySymbol}
              </span>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount || ''}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="pl-8 text-xl font-extrabold font-mono tabular-nums bg-surface-container-low border-input text-foreground h-12 focus-visible:ring-primary"
                required
              />
            </div>
          </div>

          <PaymentLinkActions
            handles={targetMember?.user?.paymentHandles}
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
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs uppercase tracking-wider px-5 cursor-pointer shadow-xs active:scale-95 min-h-[44px]"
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
