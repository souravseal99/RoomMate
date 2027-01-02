import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckSquare,
  Square,
  Clock,
  LogOut,
  Trash2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { useExpenseBalancesQuery } from '@/hooks/queries/useExpenseQueries';
import { useHouseholdChoresQuery } from '@/hooks/queries/useChoreQueries';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, getCurrencySymbol } from '@/utils/utils';

interface DepartureAuditTabProps {
  onOpenLeaveModal?: () => void;
  onOpenDeleteModal?: () => void;
}

export function DepartureAuditTab({ onOpenLeaveModal, onOpenDeleteModal }: DepartureAuditTabProps) {
  const navigate = useNavigate();
  const { activeHousehold, activeHouseholdId, householdMembers } = useHousehold();
  const { email, name, userId: authUserId } = useAuth();

  const {
    data: balancesData,
    isLoading: isBalancesLoading,
    isError: isBalancesError,
    refetch: refetchBalances,
  } = useExpenseBalancesQuery(activeHouseholdId);
  const {
    data: chores = [],
    isLoading: isChoresLoading,
    isError: isChoresError,
    refetch: refetchChores,
  } = useHouseholdChoresQuery(activeHouseholdId);

  const isChecksLoading = isBalancesLoading || isChoresLoading;
  const hasChecksError = isBalancesError || isChoresError;

  // Match current user
  const currentMember = useMemo(() => {
    return (
      householdMembers.find(
        (m) =>
          (authUserId && m.userId === authUserId) ||
          (email && m.user?.email?.toLowerCase() === email.toLowerCase()) ||
          (name && m.user?.name?.toLowerCase() === name.toLowerCase())
      ) || null
    );
  }, [householdMembers, authUserId, email, name]);

  const currentUserId = currentMember?.userId || authUserId;
  const isAdmin = currentMember?.role === 'ADMIN';

  // 1. Balance verification
  const userBalance = useMemo(() => {
    if (!balancesData?.balances || balancesData.balances.length === 0) return 0;
    const found = balancesData.balances.find(
      (b) =>
        (currentUserId && b.userId === currentUserId) ||
        (name && b.name?.toLowerCase() === name.toLowerCase())
    );
    return found ? found.balance : 0;
  }, [balancesData, currentUserId, name]);

  const isFinancialSettled = Math.abs(userBalance) < 0.01;

  // 2. Pending chores verification
  const myPendingChores = useMemo(() => {
    if (!currentUserId) return [];
    return chores.filter((c) => c.assignedToId === currentUserId && !c.completed);
  }, [chores, currentUserId]);

  const areChoresCleared = myPendingChores.length === 0;

  // Manual checklist states
  const [manualChecks, setManualChecks] = useState<Record<string, boolean>>({
    keys: false,
    pantry: false,
  });

  const toggleManualCheck = (key: 'keys' | 'pantry') => {
    setManualChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleInitiateMoveOut = () => {
    if (onOpenLeaveModal) {
      onOpenLeaveModal();
    } else {
      toast.info('Opening leave space confirmation.');
    }
  };

  const handleInitiateDissolve = () => {
    if (!isAdmin) {
      toast.error('Only household admins can delete this space.');
      return;
    }
    if (onOpenDeleteModal) {
      onOpenDeleteModal();
    } else {
      toast.warning('Admin authorization required.');
    }
  };

  const currencySymbol = getCurrencySymbol(activeHousehold?.settings?.currency);

  if (isChecksLoading) {
    return (
      <Card
        role="status"
        aria-busy="true"
        className="bg-card rounded-xl p-6 border border-border shadow-none text-xs text-muted-foreground"
      >
        Checking your balances and assigned chores...
      </Card>
    );
  }

  if (hasChecksError) {
    return (
      <Card
        role="alert"
        className="bg-card rounded-xl p-6 border border-border shadow-none text-center space-y-3"
      >
        <p className="font-display font-semibold text-base text-destructive">
          Could not verify exit checklist.
        </p>
        <p className="text-xs text-muted-foreground">
          Retry before leaving so balances and chores are verified accurately.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void refetchBalances();
            void refetchChores();
          }}
          className="min-h-11 px-4 rounded-lg text-sm font-medium cursor-pointer"
        >
          Retry
        </Button>
      </Card>
    );
  }

  return (
    <Card className="@container bg-card rounded-xl shadow-none border border-border flex flex-col gap-6 w-full motion-safe:animate-in motion-safe:fade-in duration-200 overflow-hidden p-5">
      {/* Header */}
      <CardHeader className="p-0 border-b border-border/60 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="font-semibold text-lg text-foreground font-display tracking-tight">
              <h2>Leave space</h2>
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Settle balances and chores before moving out.
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="px-3 py-1 rounded-full bg-surface-container text-muted-foreground border-border text-xs font-medium self-start"
          >
            Checklist
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Moving Out Step-by-Step Checklist (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <h3 className="font-bold text-xs text-foreground font-display">
            Your Departure Pre-Flight (Moving out of {activeHousehold?.name || 'Space'})
          </h3>

          <div className="bg-muted/40 p-4 rounded-xl border border-border/80 flex flex-col gap-3">
            {/* Item 1: Financial Settlement (Live) */}
            <div className="flex items-start gap-3 p-2.5 rounded-lg bg-surface-container/60 border border-border/60">
              {isFinancialSettled ? (
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle
                  className="w-4 h-4 text-destructive shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-xs text-foreground">
                    1. Settle shared balances
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-xs font-medium ${
                      isFinancialSettled
                        ? 'bg-primary/10 text-primary border-primary/25'
                        : 'bg-destructive/10 text-destructive border-destructive/25'
                    }`}
                  >
                    {isFinancialSettled ? 'Resolved' : 'Pending settle'}
                  </Badge>
                </div>
                <span className="text-xs text-muted-foreground leading-relaxed mt-0.5 tabular-nums">
                  {isFinancialSettled
                    ? `All debts are fully settled (${formatCurrency(0, activeHousehold?.settings?.currency)} balance).`
                    : userBalance > 0
                      ? `You are owed ${currencySymbol}${userBalance.toFixed(2)} by flatmates before leaving.`
                      : `You owe ${currencySymbol}${Math.abs(userBalance).toFixed(2)} to flatmates. Please settle up.`}
                </span>
                {!isFinancialSettled && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('/expenses')}
                    className="mt-2 self-start px-3.5 py-1.5 min-h-[44px] h-auto rounded-lg bg-surface-container hover:bg-surface-container-high text-primary border-primary/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer motion-safe:active:scale-95 transition-colors"
                  >
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Settle Balances Now</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Item 2: Chore Clearances (Live) */}
            <div className="flex items-start gap-3 p-2.5 rounded-lg bg-surface-container/60 border border-border/60">
              {areChoresCleared ? (
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Clock
                  className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-xs text-foreground">
                    2. Finish or reassign chores
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-xs font-medium tabular-nums ${
                      areChoresCleared
                        ? 'bg-primary/10 text-primary border-primary/25'
                        : 'bg-surface-container text-foreground border-border'
                    }`}
                  >
                    {areChoresCleared ? 'Cleared' : `${myPendingChores.length} pending`}
                  </Badge>
                </div>
                <span className="text-xs text-muted-foreground leading-relaxed mt-0.5 tabular-nums">
                  {areChoresCleared
                    ? 'You have 0 pending assigned chores in this space.'
                    : `Complete or reassign your ${myPendingChores.length} scheduled duty items.`}
                </span>
                {!areChoresCleared && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => navigate('/chores')}
                    className="mt-2 self-start px-3.5 py-1.5 min-h-[44px] h-auto rounded-lg bg-surface-container hover:bg-surface-container-high text-primary border-primary/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer motion-safe:active:scale-95 transition-colors"
                  >
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reassign Chores</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Item 3: Key Fob Handover (Manual) */}
            <button
              type="button"
              aria-pressed={manualChecks.keys}
              onClick={() => toggleManualCheck('keys')}
              className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-muted/60 transition-colors text-left cursor-pointer group min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {manualChecks.keys ? (
                <CheckSquare className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Square
                  className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="flex flex-col">
                <span className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">
                  3. Physical Key Fob &amp; Remote Handover
                </span>
                <span className="text-xs text-muted-foreground leading-relaxed">
                  Return apartment keys, garage clickers, and mail keys to the host admin.
                </span>
              </div>
            </button>

            {/* Item 4: Pantry & Storage Clear-Out (Manual) */}
            <button
              type="button"
              aria-pressed={manualChecks.pantry}
              onClick={() => toggleManualCheck('pantry')}
              className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-muted/60 transition-colors text-left cursor-pointer group min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {manualChecks.pantry ? (
                <CheckSquare className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Square
                  className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="flex flex-col">
                <span className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">
                  4. Pantry &amp; Storage Clear-Out
                </span>
                <span className="text-xs text-muted-foreground leading-relaxed">
                  Verify personal food, refrigerator shelves, and communal lockers are emptied.
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <Button
              type="button"
              variant="destructive"
              onClick={handleInitiateMoveOut}
              className="rm-press px-5 min-h-11 rounded-lg font-semibold text-xs flex items-center gap-2 cursor-pointer transition-opacity"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Leave space</span>
            </Button>
          </div>
        </div>

        {/* Right Column: Delete space (5 cols) */}
        <div className="lg:col-span-5 bg-destructive/5 border border-destructive/20 p-5 rounded-xl flex flex-col gap-3">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            <h3 className="font-semibold text-sm font-display">Delete space</h3>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            Permanently remove {activeHousehold?.name || 'this space'} and revoke access for all{' '}
            {householdMembers.length} flatmates.
          </p>

          <Card className="bg-card p-3 rounded-lg border border-border flex flex-col gap-1 text-xs text-muted-foreground shadow-none tabular-nums">
            <span className="font-semibold text-destructive">What happens:</span>
            <span>• Removes access for all {householdMembers.length} residents</span>
            <span>• Archives shared expenses and shopping items</span>
            <span>• Invalidates the current invite code</span>
          </Card>

          <Button
            type="button"
            variant="outline"
            onClick={handleInitiateDissolve}
            disabled={!isAdmin}
            className="rm-press w-full mt-2 bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground min-h-11 rounded-lg font-semibold text-xs transition-colors border-destructive/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>{isAdmin ? 'Delete space' : 'Admin required'}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default DepartureAuditTab;
