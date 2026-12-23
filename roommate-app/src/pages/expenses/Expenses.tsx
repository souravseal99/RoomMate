import { useState } from 'react';
import { Plus, AlertCircle } from 'lucide-react';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { getCurrentUserId } from '@/utils/jwt';
import {
  useExpensesQuery,
  useExpenseBalancesQuery,
  useDeleteExpenseMutation,
} from '@/hooks/queries/useExpenseQueries';
import {
  ExpensesSubHeader,
  ExpensesTabBar,
  ActiveLedgerTab,
  PaybackRoutesTab,
  SpendCapsBudgetsTab,
  ReceiptVaultTab,
  AddExpenseDialog,
  QuickSettleModal,
  SundaySquareUpModal,
  NetBalanceBannerSkeleton,
  RoommateBalancesSkeleton,
  ExpenseLedgerSkeleton,
  type ExpensesTabId,
} from '@/components/expenses';
import { toast } from 'sonner';

export default function Expenses() {
  const { selectedHousehold, householdMembers, activeHouseholdId, activeHousehold } =
    useHousehold();
  const { userId: authUserId } = useAuth();
  const currentUserId = authUserId || getCurrentUserId() || '';

  const householdId = selectedHousehold?.key || activeHouseholdId || '';
  const householdName = selectedHousehold?.value || 'Household';

  // Tab State (4-tab contextual disclosure)
  const [activeTab, setActiveTab] = useState<ExpensesTabId>('tab-active-ledger');

  // Dialog States
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isQuickSettleOpen, setIsQuickSettleOpen] = useState(false);
  const [isSundaySquareUpOpen, setIsSundaySquareUpOpen] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);
  const [activeSettlementTarget, setActiveSettlementTarget] = useState<{
    fromUserId: string;
    fromName: string;
    toUserId: string;
    toName: string;
    amount: number;
  } | null>(null);

  // Query Hooks
  const { data: expenses = [], isLoading: isExpensesLoading } = useExpensesQuery(householdId);
  const { data: balancesData, isLoading: isBalancesLoading } = useExpenseBalancesQuery(householdId);
  const deleteExpenseMutation = useDeleteExpenseMutation();

  const balances = balancesData?.balances || [];
  const settlements = balancesData?.settlements || [];

  const isLoading = isExpensesLoading || isBalancesLoading;

  const userBalanceEntry = balances.find((b) => b.userId === currentUserId);
  const netBalance = userBalanceEntry?.balance || 0;
  const hasPendingDebts = settlements.some(
    (s) => s.fromUserId === currentUserId || s.toUserId === currentUserId
  );

  const handleBannerSettle = () => {
    // If current user owes money, find the largest settlement they owe to pre-fill counterparty
    const userDebts = settlements
      .filter((s) => s.fromUserId === currentUserId)
      .sort((a, b) => b.amount - a.amount);

    if (userDebts.length > 0) {
      const topDebt = userDebts[0];
      handleOpenSettle({
        fromUserId: topDebt.fromUserId,
        fromName: topDebt.fromName,
        toUserId: topDebt.toUserId,
        toName: topDebt.toName,
        amount: topDebt.amount,
      });
    } else {
      handleOpenSettle();
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!householdId) return;
    setDeletingExpenseId(expenseId);
    try {
      await deleteExpenseMutation.mutateAsync({ expenseId, householdId });
      toast.success('Expense removed successfully');
    } catch (error: unknown) {
      console.error('Failed to delete expense:', error);
      toast.error('Failed to delete expense');
    } finally {
      setDeletingExpenseId(null);
    }
  };

  const handleOpenSettle = (target?: {
    fromUserId: string;
    fromName: string;
    toUserId: string;
    toName: string;
    amount: number;
  }) => {
    if (target) {
      setActiveSettlementTarget(target);
    } else {
      setActiveSettlementTarget(null);
    }
    setIsQuickSettleOpen(true);
  };

  const handleExportCsv = () => {
    if (expenses.length === 0) {
      toast.info('No expenses available in ledger to export.');
      return;
    }

    const headers = ['Date', 'Description', 'Payer', 'Total Amount', 'Split Count'];
    const rows = expenses.map((e) => [
      new Date(e.createdAt).toISOString().split('T')[0],
      `"${e.description.replace(/"/g, '""')}"`,
      `"${e.paidBy?.name || 'Unknown'}"`,
      e.amount.toFixed(2),
      (e.splits?.length || 1).toString(),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${householdName.toLowerCase().replace(/\s+/g, '-')}-ledger.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('Household ledger exported to CSV!');
  };

  if (!selectedHousehold?.value) {
    return (
      <section className="container mx-auto px-4 py-8 max-w-5xl flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-surface-container flex items-center justify-center text-muted-foreground border border-border">
          <AlertCircle className="w-8 h-8 text-primary" />
        </div>
        <div className="space-y-1 max-w-md">
          <h2 className="text-xl font-bold text-foreground">No Household Selected</h2>
          <p className="text-xs text-muted-foreground">
            Please select or create a household space in the top navigation bar to view and manage
            shared expenses.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="w-full max-w-[1360px] mx-auto space-y-6 motion-safe:animate-in motion-safe:fade-in duration-300 pb-16">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`Expenses hub for ${householdName}. Net balance $${Math.abs(netBalance).toFixed(2)}. ${settlements.length} pending payback routes.`}
      </div>

      {/* 1. TOP OPERATIONAL SUB-HEADER */}
      <ExpensesSubHeader
        householdName={householdName}
        members={householdMembers}
        hasPendingDebts={settlements.length > 0}
        onExportCsv={handleExportCsv}
        onOpenSundaySquareUp={() => setIsSundaySquareUpOpen(true)}
      />

      {/* 2. 4-TAB CONTEXTUAL NAVIGATION BAR */}
      <ExpensesTabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        badgeCount={{
          ledgerCount: expenses.length,
          debtsCount: settlements.length,
          receiptsCount: expenses.length,
        }}
      />

      {/* 3. DYNAMIC TAB PANELS */}
      {isLoading ? (
        <div className="space-y-6">
          <NetBalanceBannerSkeleton />
          <RoommateBalancesSkeleton />
          <ExpenseLedgerSkeleton />
        </div>
      ) : (
        <div
          id={`${activeTab}-panel`}
          role="tabpanel"
          aria-labelledby={activeTab}
          tabIndex={0}
          className="transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-2xl"
        >
          {activeTab === 'tab-active-ledger' && (
            <ActiveLedgerTab
              householdId={householdId}
              householdMembers={householdMembers}
              currentUserId={currentUserId}
              expenses={expenses}
              balances={balances}
              netBalance={netBalance}
              hasPendingDebts={hasPendingDebts}
              onQuickSettle={handleBannerSettle}
              onDeleteExpense={handleDeleteExpense}
              deletingExpenseId={deletingExpenseId}
              monthlyCommunalBudget={activeHousehold?.settings?.monthlyCommunalBudget ?? undefined}
              onOpenSettleModal={handleOpenSettle}
            />
          )}

          {activeTab === 'tab-payback-routes' && (
            <PaybackRoutesTab
              settlements={settlements}
              balances={balances}
              householdMembers={householdMembers}
              currentUserId={currentUserId}
              onSettle={handleOpenSettle}
            />
          )}

          {activeTab === 'tab-spend-caps' && (
            <SpendCapsBudgetsTab
              expenses={expenses}
              householdMembers={householdMembers}
              householdSettings={activeHousehold?.settings}
              onOpenSundaySquareUp={() => setIsSundaySquareUpOpen(true)}
            />
          )}

          {activeTab === 'tab-receipts' && (
            <ReceiptVaultTab expenses={expenses} householdMembers={householdMembers} />
          )}
        </div>
      )}

      {/* FLOATING ACTION BUTTON (Mobile & Desktop Quick Access) */}
      <div className="fixed bottom-24 right-4 md:bottom-8 md:right-8 z-40">
        <button
          type="button"
          aria-label="Log New Expense"
          onClick={() => setIsAddExpenseOpen(true)}
          className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg border border-primary-foreground/20 hover:bg-primary/90 motion-safe:active:scale-95 transition-all cursor-pointer min-h-[44px] min-w-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
        </button>
      </div>

      {/* MODALS */}
      <AddExpenseDialog
        open={isAddExpenseOpen}
        onOpenChange={setIsAddExpenseOpen}
        householdId={householdId}
        householdMembers={householdMembers}
        currentUserId={currentUserId}
      />

      <QuickSettleModal
        open={isQuickSettleOpen}
        onOpenChange={setIsQuickSettleOpen}
        householdId={householdId}
        householdMembers={householdMembers}
        currentUserId={currentUserId}
        initialSettlement={activeSettlementTarget}
        pendingSettlements={settlements}
      />

      <SundaySquareUpModal
        open={isSundaySquareUpOpen}
        onOpenChange={setIsSundaySquareUpOpen}
        householdName={householdName}
        pendingRoutesCount={settlements.length}
      />
    </div>
  );
}
