import { useState, useMemo } from 'react';
import { useDashboardQuery } from '@/hooks/queries/useDashboardQueries';
import { useHouseholdChoresQuery } from '@/hooks/queries/useChoreQueries';
import { useInventoryQuery } from '@/hooks/queries/useInventoryQueries';
import { useExpenseBalancesQuery, useExpensesQuery } from '@/hooks/queries/useExpenseQueries';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { getCurrentUserId } from '@/utils/jwt';
import { computeStockMetrics } from '@/utils/inventoryStock';
import {
  DashboardHeroCockpit,
  QuickActionsBar,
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
  const { data: expenses = [] } = useExpensesQuery(activeHouseholdId);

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

  const nextChoreDue = nextChore?.nextDue;

  // Format chore due text
  const urgentChoreDueText = useMemo(() => {
    if (!nextChoreDue) return '';
    try {
      const dueDate = new Date(nextChoreDue);
      const now = new Date();
      const isToday = dueDate.toDateString() === now.toDateString();
      const timeStr = dueDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return isToday
        ? `Due Today · ${timeStr}`
        : `Due ${dueDate.toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${timeStr}`;
    } catch {
      return 'Due Soon';
    }
  }, [nextChoreDue]);

  // Determine user-specific peer debt resolution
  const { peerDebtName, peerDebtAmount, peerDebtDescription, isUserDebtor, primaryDebt } =
    useMemo(() => {
      const settlements = balancesData?.settlements || [];

      // 1. Check if the authenticated user owes money
      const myDebtsOwed = settlements
        .filter((s) => s.fromUserId === currentUserId && s.amount > 0)
        .sort((a, b) => b.amount - a.amount);

      if (myDebtsOwed.length > 0) {
        const top = myDebtsOwed[0];
        const latestExp = expenses.find((e) => e.paidById === top.toUserId);
        return {
          peerDebtName: top.toName,
          peerDebtAmount: top.amount,
          peerDebtDescription: latestExp?.description || 'Household Split',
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
          peerDebtDescription: 'Outstanding Share',
          isUserDebtor: false,
          primaryDebt: top,
        };
      }

      // 3. User is all settled up
      return {
        peerDebtName: '',
        peerDebtAmount: 0,
        peerDebtDescription: 'All settled up',
        isUserDebtor: true,
        primaryDebt: undefined,
      };
    }, [balancesData?.settlements, currentUserId, expenses]);

  if (isLoading) {
    return (
      <div className="w-full max-w-[1360px] mx-auto py-1 sm:py-2 space-y-4">
        <DashboardSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="w-full max-w-[1360px] mx-auto py-12 text-center space-y-3 rounded-2xl bg-card border border-border p-6"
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

  return (
    <div className="w-full max-w-[1360px] mx-auto py-1 sm:py-2 space-y-4 sm:space-y-5">
      <div className="sr-only" aria-live="polite">
        {`Dashboard loaded for ${activeHousehold?.name || 'your household'}. Net balance ${
          currentMemberBalance >= 0 ? 'credit' : 'owed'
        } $${Math.abs(currentMemberBalance).toFixed(2)}. ${lowStockItems.length} low stock items.`}
      </div>

      {/* 1. Dashboard Overview Hero */}
      <DashboardHeroCockpit
        netBalance={currentMemberBalance}
        urgentChoreName={nextChore?.description}
        urgentChoreDueText={urgentChoreDueText}
        lowStockItems={lowStockItems}
        peerDebtName={peerDebtName}
        peerDebtAmount={peerDebtAmount}
        peerDebtDescription={peerDebtDescription}
        isUserDebtor={isUserDebtor}
        onOpenSettleModal={() => handleOpenSettle()}
      />

      {/* 2. 1-Tap Living Actions Bar */}
      <QuickActionsBar
        lowStockCount={lowStockItems.length}
        debtAmount={peerDebtAmount}
        memberCount={memberCount}
        isUserDebtor={isUserDebtor}
        onOpenSettleModal={() => handleOpenSettle()}
        onOpenAddExpense={() => setIsAddExpenseOpen(true)}
        onOpenAddChore={() => setIsAddChoreOpen(true)}
      />

      {/* 3. Balanced 2-Column Main Grid (7 Cols Left / 5 Cols Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start w-full">
        {/* Left Operational Wing (7 Cols on desktop) */}
        <div className="lg:col-span-7 min-w-0 space-y-4">
          {/* Active House Ledger & Monospace Tabular Readout */}
          <OdometerBalanceCard
            expensesAmount={currentMemberBalance}
            balances={balancesData?.balances || []}
            settlements={balancesData?.settlements || []}
            recentBills={balancesData?.recentBills || []}
            budgetSpent={balancesData?.budget?.spent ?? 0}
            budgetTotal={balancesData?.budget?.total ?? 0}
            onOpenSettleModal={(target) => handleOpenSettle(target)}
          />

          {/* Shared Pantry Inventory Card */}
          <PantryFuelGauges />
        </div>

        {/* Right Communal Wing (5 Cols on desktop) */}
        <div className="lg:col-span-5 min-w-0 space-y-4">
          {/* Duty Stamp Card & Rotation with 10-Day Streak */}
          <DutyStampPunchcard urgentChore={nextChore} />

          {/* Tonight's Kitchen Table (Commons & Dinner Coordination) */}
          <KitchenTableCard />

          {/* Household Pulse Activity Feed with Reaction Counters */}
          <ActivityFeedSection />
        </div>
      </div>

      {/* Inline Settlement Dialog Modal */}
      <SettlementModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        recipientName={settleRecipient.name}
        recipientSubtext={activeHousehold?.name || 'My Household'}
        amount={settleRecipient.amount}
        fromUserId={settleRecipient.fromUserId}
        toUserId={settleRecipient.toUserId}
        paymentMethod="Default House Checking"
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
