import { useMemo } from 'react';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { useHouseholdChoresQuery } from '@/hooks/queries/useChoreQueries';
import { useInventoryQuery } from '@/hooks/queries/useInventoryQueries';
import { useExpenseBalancesQuery, useExpensesQuery } from '@/hooks/queries/useExpenseQueries';
import { useAddLowStockToCartMutation } from '@/hooks/queries/useShoppingCartQueries';
import { computeStockMetrics } from '@/utils/inventoryStock';
import { getCurrencySymbol } from '@/utils/utils';
import { DutyOperationsCard } from './overview/DutyOperationsCard';
import { PantryReservesCard } from './overview/PantryReservesCard';
import {
  FairnessLedgerSnapshotCard,
  type MemberOutlayEntry,
} from './overview/FairnessLedgerSnapshotCard';

const OUTLAY_COLORS = ['bg-primary', 'bg-secondary', 'bg-tertiary', 'bg-muted-foreground'];

interface OverviewVitalsTabProps {
  onNavigateTab: (tab: string) => void;
  onOpenSettleModal?: () => void;
}

export function OverviewVitalsTab({
  onNavigateTab,
  onOpenSettleModal,
}: Readonly<OverviewVitalsTabProps>) {
  const { activeHousehold, activeHouseholdId, householdMembers } = useHousehold();
  const { email, name } = useAuth();

  const { data: chores = [] } = useHouseholdChoresQuery(activeHouseholdId);
  const { data: inventory = [] } = useInventoryQuery(activeHouseholdId || undefined);
  const { data: balancesData } = useExpenseBalancesQuery(activeHouseholdId);
  const { data: expenses = [] } = useExpensesQuery(activeHouseholdId);
  const addLowStockMutation = useAddLowStockToCartMutation();

  const currentMember = useMemo(
    () =>
      householdMembers.find(
        (m) =>
          (email && m.user?.email?.toLowerCase() === email.toLowerCase()) ||
          (name && m.user?.name?.toLowerCase() === name.toLowerCase())
      ) || null,
    [householdMembers, email, name]
  );

  const currentUserId = currentMember?.userId;
  const totalTasks = chores.length;
  const completedTasks = chores.filter((c) => c.completed).length;
  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;

  const upNextChore = useMemo(() => {
    const pending = chores.filter((c) => !c.completed);
    if (pending.length === 0) return null;
    return [...pending].sort(
      (a, b) => new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime()
    )[0];
  }, [chores]);

  const recentlyCompleted = useMemo(() => chores.filter((c) => c.completed).slice(0, 2), [chores]);

  const lowStockItems = useMemo(
    () =>
      inventory.filter(
        (item) =>
          computeStockMetrics(item.quantity, item.lowThreshold ?? item.threshold ?? 1).status !==
          'ok'
      ),
    [inventory]
  );

  const userBalance = useMemo(() => {
    if (!balancesData?.balances || balancesData.balances.length === 0) return 0;
    const found = balancesData.balances.find(
      (b) =>
        (currentUserId && b.userId === currentUserId) ||
        (name && b.name?.toLowerCase() === name.toLowerCase())
    );
    return found ? found.balance : 0;
  }, [balancesData, currentUserId, name]);

  const relevantSettlements = useMemo(
    () => (balancesData?.settlements ? balancesData.settlements.slice(0, 2) : []),
    [balancesData]
  );

  const totalSpending = useMemo(
    () => expenses.reduce((sum, e) => sum + (e.amount || 0), 0),
    [expenses]
  );

  const memberOutlays = useMemo<MemberOutlayEntry[]>(
    () =>
      householdMembers.map((member, index) => {
        const memberExpenses = expenses.filter(
          (e) =>
            e.paidById === member.userId ||
            e.paidBy?.userId === member.userId ||
            (member.user?.name && e.paidBy?.name?.toLowerCase() === member.user.name.toLowerCase())
        );
        const paidTotal = memberExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
        const percentage = totalSpending > 0 ? Math.round((paidTotal / totalSpending) * 100) : 0;
        const completedCount = chores.filter(
          (c) => c.assignedToId === member.userId && c.completed
        ).length;
        const isYou = Boolean(
          (currentUserId && member.userId === currentUserId) ||
          (name && member.user?.name?.toLowerCase() === name.toLowerCase())
        );

        return {
          householdMemberId: member.householdMemberId,
          memberName: member.user?.name || 'Roommate',
          paidTotal,
          percentage,
          completedCount,
          color: OUTLAY_COLORS[index % OUTLAY_COLORS.length],
          isYou,
        };
      }),
    [householdMembers, expenses, totalSpending, chores, currentUserId, name]
  );

  const handleRemindChore = async () => {
    if (!upNextChore) return;
    const targetName = upNextChore.assignedToName || 'Roommate';
    const nudgeMsg = `Hey ${targetName}! Friendly reminder to knock out "${upNextChore.description}" for our household.`;
    try {
      await navigator.clipboard.writeText(nudgeMsg);
      toast.success(`Copied reminder for ${targetName} to clipboard`, {
        description: `"${upNextChore.description}"`,
        icon: <Send className="w-4 h-4 text-primary" />,
      });
    } catch {
      toast.error('Unable to copy reminder to clipboard.');
    }
  };

  const handlePushCart = () => {
    if (!activeHouseholdId) return;
    addLowStockMutation.mutate(activeHouseholdId, {
      onSuccess: () => {
        toast.success(
          `Pushed ${lowStockItems.length} low-stock item${
            lowStockItems.length === 1 ? '' : 's'
          } to shared cart`
        );
      },
    });
  };

  const currencySymbol = getCurrencySymbol(activeHousehold?.settings?.currency);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full motion-safe:animate-in motion-safe:fade-in duration-200">
      <div className="lg:col-span-6 flex flex-col gap-6">
        <DutyOperationsCard
          totalTasks={totalTasks}
          completedTasks={completedTasks}
          completionPercentage={completionPercentage}
          upNextChore={upNextChore}
          recentlyCompleted={recentlyCompleted}
          onRemindChore={handleRemindChore}
        />
        <PantryReservesCard
          lowStockItems={lowStockItems}
          isPushingToCart={addLowStockMutation.isPending}
          onPushCart={handlePushCart}
        />
      </div>

      <div className="lg:col-span-6 flex flex-col gap-6">
        <FairnessLedgerSnapshotCard
          householdName={activeHousehold?.name || 'Current Space'}
          currencySymbol={currencySymbol}
          userBalance={userBalance}
          currentUserId={currentUserId}
          currentUserName={name}
          relevantSettlements={relevantSettlements}
          totalSpending={totalSpending}
          memberOutlays={memberOutlays}
          onNavigateTab={onNavigateTab}
          onOpenSettleModal={onOpenSettleModal}
        />
      </div>
    </div>
  );
}

export default OverviewVitalsTab;
