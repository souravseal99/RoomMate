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
===FORMAT_OUTPUT_END:roommate-app/src/components/expenses/QuickSettleModal.tsx===
===FORMAT_OUTPUT_START:roommate-app/src/pages/settings/Settings.tsx===
import { useState, useEffect } from 'react';
import {
  Palette,
  Bell,
  Globe,
  Download,
  Activity,
  RotateCcw,
  Check,
  FileSpreadsheet,
  FileCode,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useTheme } from '@/contexts/ThemeContext';
import useHousehold from '@/hooks/useHousehold';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getSavedPreferences,
  savePreferencesLocally,
  exportHouseholdLedger,
  checkHealthLatency,
  getUserPreferences,
  updateUserPreferences,
  type UserPreferences,
} from '@/api/settingsApi';
import { toast } from 'sonner';

const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'CAD', label: 'CAD (C$) — Canadian Dollar' },
  { code: 'AUD', label: 'AUD (A$) — Australian Dollar' },
];

export default function Settings() {
  const queryClient = useQueryClient();
  const { themeName, setTheme, availableThemes } = useTheme();
  const { activeHousehold } = useHousehold();
  const activeHouseholdId = activeHousehold?.householdId || '';
  const householdName = activeHousehold?.name || 'Household';

  // Local preferences state
  const [preferences, setPreferences] = useState<UserPreferences>(() => getSavedPreferences());
  const [isSavingPaymentHandles, setIsSavingPaymentHandles] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{ status: string; latencyMs: number } | null>(
    null
  );
  const [isCheckingPing, setIsCheckingPing] = useState(false);

  useEffect(() => {
    let active = true;
    getUserPreferences()
      .then((remote) => {
        if (!active) return;
        setPreferences((prev) => {
          const merged = {
            ...prev,
            ...remote,
            paymentHandles: remote.paymentHandles || prev.paymentHandles || {},
          };
          savePreferencesLocally(merged);
          return merged;
        });
      })
      .catch(() => {
        // Keep locally saved preferences available if the API is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePaymentHandleChange = (
    key: keyof NonNullable<UserPreferences['paymentHandles']>,
    value: string
  ) => {
    setPreferences((prev) => ({
      ...prev,
      paymentHandles: { ...prev.paymentHandles, [key]: value },
    }));
  };

  const handleSavePaymentHandles = async () => {
    const paymentHandles = Object.fromEntries(
      Object.entries(preferences.paymentHandles || {})
        .map(([key, value]) => [key, value?.trim()])
        .filter(([, value]) => Boolean(value))
    ) as UserPreferences['paymentHandles'];
    setIsSavingPaymentHandles(true);
    try {
      const saved = await updateUserPreferences({ paymentHandles });
      const updated = {
        ...preferences,
        paymentHandles: saved.paymentHandles || {},
      };
      setPreferences(updated);
      savePreferencesLocally(updated);
      toast.success('Payment handles saved to your profile');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Could not save payment handles');
    } finally {
      setIsSavingPaymentHandles(false);
    }
  };

  // Sync theme changes with preferences state
  useEffect(() => {
    setPreferences((prev) => {
      const updated = { ...prev, theme: themeName };
      savePreferencesLocally(updated);
      return updated;
    });
  }, [themeName]);

  const handleUpdatePreference = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    setPreferences((prev) => {
      const updated = { ...prev, [key]: value };
      savePreferencesLocally(updated);
      return updated;
    });
    toast.success('Preference saved');
  };

  const handleToggleNotification = (key: keyof UserPreferences['notifications']) => {
    setPreferences((prev) => {
      const updatedNotifications = {
        ...prev.notifications,
        [key]: !prev.notifications[key],
      };
      const updated = { ...prev, notifications: updatedNotifications };
      savePreferencesLocally(updated);
      return updated;
    });
    toast.success('Notification settings updated');
  };

  const handleExport = async (format: 'csv' | 'json') => {
    if (!activeHouseholdId) {
      toast.error('Please select an active household first');
      return;
    }

    if (format === 'csv') setIsExportingCsv(true);
    else setIsExportingJson(true);

    try {
      await exportHouseholdLedger(activeHouseholdId, format, householdName);
      toast.success(`Household records downloaded as ${format.toUpperCase()}`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}`);
    } finally {
      if (format === 'csv') setIsExportingCsv(false);
      else setIsExportingJson(false);
    }
  };

  const handleCheckPing = async () => {
    setIsCheckingPing(true);
    try {
      const res = await checkHealthLatency();
      setHealthStatus(res);
      toast.info(`API Response Latency: ${res.latencyMs}ms (${res.status})`);
    } catch {
      toast.error('Failed to ping server');
    } finally {
      setIsCheckingPing(false);
    }
  };

  const handleClearCache = () => {
    queryClient.clear();
    toast.success('Query cache cleared. Refreshing app...');
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-28 animate-in fade-in duration-300">
      {/* 1. Header Hero Card */}
      <Card className="rounded-3xl p-6 sm:p-8 bg-card border-border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-black text-2xl sm:text-3xl text-foreground tracking-tight">
              Settings &amp; Preferences
            </h1>
            <Badge
              variant="outline"
              className="bg-primary/10 text-primary border-primary/20 text-xs font-bold px-2.5 py-0.5 rounded-full"
            >
              Workspace v1.5.0
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">
            Customize visual themes, notification routing, financial currency, and ledger backups
            for {householdName}.
          </p>
        </div>

        <Badge
          variant="secondary"
          className="px-3 py-1.5 rounded-xl bg-surface-container text-foreground text-xs font-bold border border-border/60 shrink-0 flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Active Space: {householdName}</span>
        </Badge>
      </Card>

      {/* 2. Bento Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Appearance, Notifications & House Charter (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Section 1: Appearance & Theme Engine */}
          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Palette className="w-4 h-4 stroke-[2.2]" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-foreground">
                  Appearance &amp; Theme Engine
                </h2>
                <p className="text-xs text-muted-foreground">
                  Instant zero-flash visual theming across all screens
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {availableThemes.map((theme) => {
                const isSelected = themeName === theme.name;
                return (
                  <button
                    key={theme.name}
                    type="button"
                    onClick={() => setTheme(theme.name)}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer active:scale-95 flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-primary/10 border-primary shadow-xs'
                        : 'bg-surface-container-low border-border/60 hover:bg-surface-container'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className="w-5 h-5 rounded-full border border-black/20 shadow-2xs"
                        style={{ backgroundColor: theme.swatch }}
                      />
                      {isSelected && (
                        <div className="w-4 h-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-display font-bold text-xs text-foreground leading-tight">
                        {theme.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{theme.fontLabel}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Section 2: Notification Channels */}
          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 stroke-[2.2]" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-foreground">
                  Notification Channels &amp; Alerts
                </h2>
                <p className="text-xs text-muted-foreground">
                  Control which flatmate activities trigger alerts
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-1">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-foreground">
                    Chore Assignment Alerts
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Get notified when a roommate assigns you a chore or swaps duties
                  </p>
                </div>
                <Switch
                  checked={preferences.notifications.choreAssigned}
                  onCheckedChange={() => handleToggleNotification('choreAssigned')}
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-border/40 pt-3">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-foreground">Due Date Reminders</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Gentle nudge 24 hours and 2 hours before your chore is due
                  </p>
                </div>
                <Switch
                  checked={preferences.notifications.choreDue}
                  onCheckedChange={() => handleToggleNotification('choreDue')}
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-border/40 pt-3">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-foreground">
                    New Shared Expense Alerts
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Instant alert whenever a flatmate logs an expense with your owed split
                  </p>
                </div>
                <Switch
                  checked={preferences.notifications.expenseAdded}
                  onCheckedChange={() => handleToggleNotification('expenseAdded')}
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-border/40 pt-3">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-foreground">
                    Settlement Confirmations
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Notify you immediately when someone records a balance payment
                  </p>
                </div>
                <Switch
                  checked={preferences.notifications.settlementConfirmed}
                  onCheckedChange={() => handleToggleNotification('settlementConfirmed')}
                />
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-border/40 pt-3">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold text-foreground">
                    Low Stock &amp; Pantry Warnings
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Alert when pantry items drop below their minimum restock threshold
                  </p>
                </div>
                <Switch
                  checked={preferences.notifications.lowStockAlerts}
                  onCheckedChange={() => handleToggleNotification('lowStockAlerts')}
                />
              </div>
            </div>
          </Card>

          {/* Section 6: House Charter & Co-Living Etiquette */}
          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 stroke-[2.2]" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-foreground">
                  House Charter &amp; Etiquette Guidelines
                </h2>
                <p className="text-xs text-muted-foreground">
                  Shared standards for frictionless co-living in {householdName}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground leading-relaxed pt-1">
              <div className="p-3 rounded-xl bg-surface-container-low border border-border/50 space-y-1">
                <p className="font-bold text-foreground">🌙 Quiet Hours Rhythm</p>
                <p>
                  11:00 PM – 8:00 AM on weekdays. Keep shared spaces peaceful before morning coffee.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-surface-container-low border border-border/50 space-y-1">
                <p className="font-bold text-foreground">🍽️ 24-Hour Kitchen Sink Rule</p>
                <p>Dishes unloaded into dishwasher or hand-washed within 24 hours of meal prep.</p>
              </div>

              <div className="p-3 rounded-xl bg-surface-container-low border border-border/50 space-y-1">
                <p className="font-bold text-foreground">🧾 Transparent Expense Logging</p>
                <p>
                  Log shared groceries or utilities within 48 hours with receipt photo for karma
                  credit.
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Currency Localization, Data Export & Diagnostics (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Section 3: Regional & Financial Localization */}
          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4 stroke-[2.2]" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-foreground">
                  Financial Localization
                </h2>
                <p className="text-xs text-muted-foreground">Currency symbol and date formatting</p>
              </div>
            </div>

            <div className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Display Currency</Label>
                <Select
                  value={preferences.currency}
                  onValueChange={(val) => handleUpdatePreference('currency', val)}
                >
                  <SelectTrigger className="min-h-[44px] bg-surface-container border-border rounded-xl text-xs">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border rounded-xl">
                    {CURRENCY_OPTIONS.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Date Format</Label>
                <Select
                  value={preferences.dateFormat}
                  onValueChange={(val) => handleUpdatePreference('dateFormat', val)}
                >
                  <SelectTrigger className="min-h-[44px] bg-surface-container border-border rounded-xl text-xs">
                    <SelectValue placeholder="Select date format" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border rounded-xl">
                    <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (e.g. 11/18/2026)</SelectItem>
                    <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (e.g. 18/11/2026)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Pantry Units</Label>
                <Select
                  value={preferences.measurementUnit}
                  onValueChange={(val) => handleUpdatePreference('measurementUnit', val)}
                >
                  <SelectTrigger className="min-h-[44px] bg-surface-container border-border rounded-xl text-xs">
                    <SelectValue placeholder="Select units" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border rounded-xl">
                    <SelectItem value="Metric">Metric (kg, L, pack)</SelectItem>
                    <SelectItem value="Imperial">Imperial (lbs, gal, oz)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Payment handles used by roommates when settling balances */}
          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="space-y-1 border-b border-border/50 pb-3">
              <h2 className="font-display font-bold text-base text-foreground">Payment Handles</h2>
              <p className="text-xs text-muted-foreground">
                Save the usernames or IDs roommates can use to pay you. Only populated, validated
                handles are shared with members of your household.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ['upiId', 'UPI ID', 'name@bank'],
                  ['venmoUsername', 'Venmo username', '@username'],
                  ['revolutTag', 'Revolut tag', '@username'],
                  ['paypalUsername', 'PayPal.Me username', 'username'],
                  ['cashAppTag', 'Cash App tag', '$cashtag'],
                ] as const
              ).map(([key, label, placeholder]) => (
                <div className="space-y-1.5" key={key}>
                  <Label htmlFor={key} className="text-xs font-semibold">
                    {label}
                  </Label>
                  <Input
                    id={key}
                    value={preferences.paymentHandles?.[key] || ''}
                    placeholder={placeholder}
                    onChange={(event) => handlePaymentHandleChange(key, event.target.value)}
                    className="bg-surface-container-low border-input"
                    maxLength={100}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleSavePaymentHandles}
                disabled={isSavingPaymentHandles}
              >
                {isSavingPaymentHandles ? 'Saving...' : 'Save Payment Handles'}
              </Button>
            </div>
          </Card>

          {/* Section 4: Data Export & Ledger Portability */}
          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Download className="w-4 h-4 stroke-[2.2]" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-foreground">
                  Data Portability &amp; Backups
                </h2>
                <p className="text-xs text-muted-foreground">
                  Download historical household records
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed pt-1">
              Download your complete communal ledger including expenses, splits, settlements, and
              chores history for {householdName}.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={isExportingCsv || !activeHouseholdId}
                onClick={() => handleExport('csv')}
                className="min-h-[44px] rounded-xl font-bold text-xs gap-2 border-border bg-card hover:bg-surface-container cursor-pointer active:scale-95"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>{isExportingCsv ? 'Exporting...' : 'Export CSV'}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={isExportingJson || !activeHouseholdId}
                onClick={() => handleExport('json')}
                className="min-h-[44px] rounded-xl font-bold text-xs gap-2 border-border bg-card hover:bg-surface-container cursor-pointer active:scale-95"
              >
                <FileCode className="w-4 h-4 text-primary" />
                <span>{isExportingJson ? 'Exporting...' : 'Export JSON'}</span>
              </Button>
            </div>
          </Card>

          {/* Section 5: System Diagnostics & Cache Troubleshooting */}
          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4 stroke-[2.2]" />
                </span>
                <div>
                  <h2 className="font-display font-bold text-base text-foreground">
                    Diagnostics &amp; Cache
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    System health and local state troubleshooting
                  </p>
                </div>
              </div>

              {healthStatus && (
                <Badge
                  variant="outline"
                  className={`text-[10px] font-bold ${
                    healthStatus.status === 'healthy'
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                      : 'bg-destructive/10 text-destructive border-destructive/30'
                  }`}
                >
                  {healthStatus.latencyMs}ms Ping
                </Badge>
              )}
            </div>

            <div className="space-y-3 pt-1">
              <div className="p-3.5 rounded-xl bg-surface-container-low border border-border/50 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-foreground">API Server Latency</p>
                  <p className="text-[11px] text-muted-foreground">
                    Check connection responsiveness
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCheckingPing}
                  onClick={handleCheckPing}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer active:scale-95"
                >
                  {isCheckingPing ? 'Pinging...' : 'Check Ping'}
                </Button>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-low border border-border/50 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-foreground">Clear Local Cache</p>
                  <p className="text-[11px] text-muted-foreground">
                    Purge cached records &amp; reload fresh data
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearCache}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 border-border cursor-pointer active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  Purge &amp; Reload
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
===FORMAT_OUTPUT_END:roommate-app/src/pages/settings/Settings.tsx===
===FORMAT_OUTPUT_START:roommate-app/src/utils/paymentLinks.ts===
export interface PaymentHandles {
  upiId?: string;
  venmoUsername?: string;
  revolutTag?: string;
  paypalUsername?: string;
  cashAppTag?: string;
}

export interface PaymentLink {
  provider: 'UPI' | 'Venmo' | 'Revolut' | 'PayPal' | 'Cash App';
  href: string;
  label: string;
}

const clean = (value?: string) => value?.trim().replace(/^[@$]/, '') || '';

export function buildPaymentLinks(
  handles: PaymentHandles | undefined,
  amount: number,
  currency: string,
  recipientName: string
): PaymentLink[] {
  if (!handles || !Number.isFinite(amount) || amount <= 0) return [];

  const value = amount.toFixed(2);
  const code = currency.toUpperCase();
  const links: PaymentLink[] = [];

  const upiId = handles.upiId?.trim() || '';
  if (code === 'INR' && /^[\w.-]{2,256}@[\w.-]{2,64}$/.test(upiId)) {
    const params = new URLSearchParams({
      pa: upiId,
      pn: recipientName,
      am: value,
      cu: 'INR',
      tn: 'RoomMate Settlement',
    });
    links.push({
      provider: 'UPI',
      href: `upi://pay?${params.toString()}`,
      label: 'Pay via UPI',
    });
  }

  const venmo = clean(handles.venmoUsername);
  if (code === 'USD' && /^[A-Za-z0-9_-]{1,30}$/.test(venmo)) {
    const params = new URLSearchParams({
      txn: 'pay',
      recipients: venmo,
      amount: value,
      note: 'RoomMate Settlement',
    });
    links.push({
      provider: 'Venmo',
      href: `venmo://paycharge?${params.toString()}`,
      label: `Pay via Venmo ($${value})`,
    });
  }

  const revolut = clean(handles.revolutTag);
  if (/^[A-Za-z0-9_-]{2,30}$/.test(revolut)) {
    links.push({
      provider: 'Revolut',
      href: `https://revolut.me/${encodeURIComponent(revolut)}`,
      label: 'Pay via Revolut',
    });
  }

  const paypal = clean(handles.paypalUsername);
  if (/^[A-Za-z0-9._-]{1,50}$/.test(paypal)) {
    links.push({
      provider: 'PayPal',
      href: `https://paypal.me/${encodeURIComponent(paypal)}/${value}${code}`,
      label: `Pay via PayPal (${value})`,
    });
  }

  const cashApp = handles.cashAppTag?.trim().replace(/^\$/, '').replace(/^@/, '') || '';
  if (code === 'USD' && /^[A-Za-z0-9_]{1,20}$/.test(cashApp)) {
    links.push({
      provider: 'Cash App',
      href: `https://cash.app/$${encodeURIComponent(cashApp)}/${value}`,
      label: `Pay via Cash App ($${value})`,
    });
  }

  return links;
}
