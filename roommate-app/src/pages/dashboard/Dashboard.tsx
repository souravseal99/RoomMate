import { useState, useMemo } from 'react';
import { ChevronDown, Plus, CheckSquare } from 'lucide-react';
import { useDashboardQuery } from '@/hooks/queries/useDashboardQueries';
import { useHouseholdChoresQuery } from '@/hooks/queries/useChoreQueries';
import { useInventoryQuery } from '@/hooks/queries/useInventoryQueries';
import { useExpenseBalancesQuery } from '@/hooks/queries/useExpenseQueries';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { getCurrentUserId } from '@/utils/jwt';
import { computeStockMetrics } from '@/utils/inventoryStock';
import { formatCurrency } from '@/utils/utils';
import {
  OdometerBalanceCard,
  DutyStampPunchcard,
  PantryFuelGauges,
  KitchenTableCard,
  ActivityFeedSection,
  SettlementModal,
  DashboardSkeleton,
} from '@/components/dashboard';
import { AddExpenseDialog } from '@/components/expenses';
import { AddChoreDialog } from '@/components/chores';

export function Dashboard() {
  const { userId: authUserId } = useAuth();
  const currentUserId = authUserId || getCurrentUserId() || '';
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddChoreOpen, setIsAddChoreOpen] = useState(false);
  const [settleRecipient, setSettleRecipient] = useState<{
    name: string;
    amount: number;
    fromUserId?: string;
    toUserId?: string;
  }>({
    name: '',
    amount: 0,
  });

  const { isLoading, isError } = useDashboardQuery();
  const { activeHouseholdId, activeHousehold, householdMembers } = useHousehold();
  const { data: chores = [] } = useHouseholdChoresQuery(activeHouseholdId);
  const { data: inventory = [] } = useInventoryQuery(activeHouseholdId);
  const { data: balancesData } = useExpenseBalancesQuery(activeHouseholdId);

  const balances = balancesData?.balances;

  // Authenticated user's real net balance in the active household
  const currentMemberBalance = useMemo(() => {
    if (!balances || !currentUserId) {
      return 0;
    }
    const myEntry = balances.find((b) => b.userId === currentUserId);
    return myEntry?.balance ?? 0;
  }, [balances, currentUserId]);

  // Determine low stock items based on household inventory thresholds
  const lowStockItems = useMemo(() => {
    return inventory.filter(
      (item) =>
        computeStockMetrics(item.quantity, item.lowThreshold ?? item.threshold ?? 2).status !== 'ok'
    );
  }, [inventory]);

  // Determine next urgent incomplete chore (prioritize high priority then earliest due date)
  const nextChore = useMemo(() => {
    const pending = chores.filter((c) => !c.completed);
    return [...pending].sort((a, b) => {
      if (a.priority === 'HIGH' && b.priority !== 'HIGH') return -1;
      if (b.priority === 'HIGH' && a.priority !== 'HIGH') return 1;
      return new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime();
    })[0];
  }, [chores]);

  // Determine user-specific peer debt resolution
  const { peerDebtName, peerDebtAmount, isUserDebtor, primaryDebt } = useMemo(() => {
    const settlements = balancesData?.settlements || [];

    // 1. Check if the authenticated user owes money
    const myDebtsOwed = settlements
      .filter((s) => s.fromUserId === currentUserId && s.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    if (myDebtsOwed.length > 0) {
      const top = myDebtsOwed[0];
      return {
        peerDebtName: top.toName,
        peerDebtAmount: top.amount,
        isUserDebtor: true,
        primaryDebt: top,
      };
    }

    // 2. Check if roommates owe the authenticated user money
    const debtsOwedToMe = settlements
      .filter((s) => s.toUserId === currentUserId && s.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    if (debtsOwedToMe.length > 0) {
      const top = debtsOwedToMe[0];
      return {
        peerDebtName: top.fromName,
        peerDebtAmount: top.amount,
        isUserDebtor: false,
        primaryDebt: top,
      };
    }

    // 3. User is all settled up
    return {
      peerDebtName: '',
      peerDebtAmount: 0,
      isUserDebtor: true,
      primaryDebt: undefined,
    };
  }, [balancesData?.settlements, currentUserId]);

  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto py-1 sm:py-2 space-y-5">
        <DashboardSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="w-full max-w-7xl mx-auto py-12 text-center space-y-3 rounded-xl bg-card border border-border p-6"
      >
        <p className="text-destructive font-bold text-base font-display">
          Failed to load dashboard metrics.
        </p>
        <p className="text-muted-foreground text-xs font-mono">
          Please make sure the server is reachable and try again.
        </p>
      </div>
    );
  }

  const handleOpenSettle = (recipient?: {
    name: string;
    amount: number;
    fromUserId?: string;
    toUserId?: string;
  }) => {
    if (recipient) {
      setSettleRecipient(recipient);
    } else if (primaryDebt) {
      setSettleRecipient({
        name: peerDebtName,
        amount: peerDebtAmount,
        fromUserId: primaryDebt.fromUserId,
        toUserId: primaryDebt.toUserId,
      });
    }
    setIsSettleModalOpen(true);
  };

  const memberCount = activeHousehold?.members?.length || householdMembers.length || 0;
  const formattedNetBalance = formatCurrency(Math.abs(currentMemberBalance));
  const balanceDirection =
    currentMemberBalance > 0
      ? 'You are owed'
      : currentMemberBalance < 0
        ? 'You owe'
        : 'All settled';

  return (
    <div className="w-full max-w-7xl mx-auto py-1 sm:py-2 space-y-5">
      <div className="sr-only" aria-live="polite">
        {`Dashboard loaded for ${activeHousehold?.name || 'your household'}. Net balance ${
          currentMemberBalance >= 0 ? 'credit' : 'owed'
        } ${formattedNetBalance}. ${lowStockItems.length} low stock items.`}
      </div>

      {/* 1. Option A Header Strip (no heavy hero banner, no duplicate KPI tiles) */}
      <section
        aria-label="Household overview"
        className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-4 border-b border-border"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground truncate">
            {activeHousehold?.name || 'Your household'}
          </h1>
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-sm text-muted-foreground">{balanceDirection}</span>
            <span
              className={`font-display text-2xl sm:text-3xl font-semibold tabular-nums ${
                currentMemberBalance > 0
                  ? 'text-primary'
                  : currentMemberBalance < 0
                    ? 'text-destructive'
                    : 'text-foreground'
              }`}
            >
              {currentMemberBalance < 0 ? '-' : ''}
              {formattedNetBalance}
            </span>
            {memberCount > 0 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {memberCount} {memberCount === 1 ? 'member' : 'members'}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsAddExpenseOpen(true)}
            className="rm-press min-h-11 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add expense</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddChoreOpen(true)}
            className="rm-press min-h-11 px-4 rounded-lg bg-card border border-border text-foreground text-sm font-medium inline-flex items-center gap-2 cursor-pointer hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CheckSquare className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>Add chore</span>
          </button>

          {peerDebtAmount > 0 && isUserDebtor && (
            <button
              type="button"
              onClick={() => handleOpenSettle()}
              className="rm-press min-h-11 px-4 rounded-lg bg-surface-container border border-border text-foreground text-sm font-medium inline-flex items-center gap-2 cursor-pointer hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Settle {formatCurrency(peerDebtAmount)}</span>
            </button>
          )}
        </div>
      </section>

      {/* 2. Calm Editorial 2-Column Grid (7 Cols Left / 5 Cols Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
        {/* Left Wing (7 Cols): Balances & Activity */}
        <div className="lg:col-span-7 min-w-0 space-y-5">
          <OdometerBalanceCard
            expensesAmount={currentMemberBalance}
            balances={balancesData?.balances || []}
            settlements={balancesData?.settlements || []}
            recentBills={balancesData?.recentBills || []}
            budgetSpent={balancesData?.budget?.spent ?? 0}
            budgetTotal={balancesData?.budget?.total ?? 0}
            onOpenSettleModal={(target) => handleOpenSettle(target)}
          />

          <ActivityFeedSection />
        </div>

        {/* Right Wing (5 Cols): Next Chore & Pantry Low Stock */}
        <div className="lg:col-span-5 min-w-0 space-y-5">
          <DutyStampPunchcard urgentChore={nextChore} />

          <PantryFuelGauges />
        </div>
      </div>

      {/* 3. Progressive disclosure for secondary coordination */}
      <details className="group border-t border-border pt-2">
        <summary className="list-none cursor-pointer min-h-11 px-1 py-2 flex items-center justify-between gap-3 text-sm font-medium text-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span>Kitchen table and dinner plans</span>
          <ChevronDown
            className="w-4 h-4 text-muted-foreground motion-safe:transition-transform motion-safe:duration-150 group-open:rotate-180 shrink-0"
            aria-hidden="true"
          />
        </summary>
        <div className="pt-2">
          <KitchenTableCard />
        </div>
      </details>

      {/* Inline Settlement Dialog Modal */}
      <SettlementModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        recipientName={settleRecipient.name}
        recipientSubtext={activeHousehold?.name || 'My Household'}
        amount={settleRecipient.amount}
        fromUserId={settleRecipient.fromUserId}
        toUserId={settleRecipient.toUserId}
      />

      {/* Inline Quick Action Dialogs (keep the user on the Dashboard) */}
      <AddExpenseDialog
        open={isAddExpenseOpen}
        onOpenChange={setIsAddExpenseOpen}
        householdId={activeHouseholdId || ''}
        householdMembers={householdMembers}
        currentUserId={currentUserId}
      />
      <AddChoreDialog
        open={isAddChoreOpen}
        onOpenChange={setIsAddChoreOpen}
        householdId={activeHouseholdId || undefined}
      />
    </div>
  );
}

export default Dashboard;
