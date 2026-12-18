import { useState, useMemo, useRef, useEffect } from 'react';
import { Plus, Sparkles, AlertCircle } from 'lucide-react';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { toast } from 'sonner';
import {
  useHouseholdChoresQuery,
  useToggleChoreMutation,
  useDeleteChoreMutation,
  useCreateChoreMutation,
} from '@/hooks/queries/useChoreQueries';
import { useActivityFeedQuery } from '@/hooks/queries/useActivityQueries';
import {
  ChoresSubHeader,
  HarmonyHealthMeter,
  type ChoreFilterOption,
  OverdueUrgencyAlert,
  WhiteboardTimelineBoard,
  FastTaskCreatorDock,
  FridgeMagnetStandings,
  SwapDutyModal,
  DutyCharterModal,
  AddChoreDialog,
} from '@/components/chores';
import { Button } from '@/components/ui/button';
import type { ChoreItem, ChoreFrequency, ChorePriority, ChoreStatus } from '@/types/choreTypes';

function getChoreStatus(
  chore: Pick<ChoreItem, 'completed' | 'nextDue'>,
  referenceToday: Date
): ChoreStatus {
  if (chore.completed) return 'COMPLETED';
  try {
    const dueDate = new Date(chore.nextDue);
    dueDate.setHours(0, 0, 0, 0);
    if (dueDate < referenceToday) return 'OVERDUE';
  } catch {
    return 'PENDING';
  }
  return 'PENDING';
}

export function Chores() {
  const { name, userId } = useAuth();
  const currentUserName = name || '';
  const { activeHousehold, selectedHousehold, householdMembers = [] } = useHousehold();
  const activeHouseholdId = activeHousehold?.householdId || selectedHousehold?.key || '';
  const isHouseholdAdmin = householdMembers.some(
    (member) => member.userId === userId && member.role === 'ADMIN'
  );

  // Filter & Dialog States
  const [filter, setFilter] = useState<ChoreFilterOption>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isDutyCharterOpen, setIsDutyCharterOpen] = useState(false);
  const [swapModalChore, setSwapModalChore] = useState<ChoreItem | null>(null);
  const [celebratingChoreIds, setCelebratingChoreIds] = useState<Set<string>>(new Set());
  const [recentlyRolledChoreIds, setRecentlyRolledChoreIds] = useState<Set<string>>(new Set());
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach(clearTimeout);
    };
  }, []);

  // Queries & Mutations
  const { data: chores = [], isLoading, isError } = useHouseholdChoresQuery(activeHouseholdId);
  const { data: activityFeed = [] } = useActivityFeedQuery(activeHouseholdId, 'all');
  const toggleMutation = useToggleChoreMutation();
  const deleteMutation = useDeleteChoreMutation();
  const createMutation = useCreateChoreMutation();

  // Cycle range display (computed from current week)
  const cycleRange = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay() + 1); // Monday
    const end = new Date(start);
    end.setDate(start.getDate() + 6); // Sunday

    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `Cycle ${fmt(start)} – ${fmt(end)}`;
  }, []);

  // Filter count metrics
  const {
    allCount,
    mineCount,
    todayCount,
    urgentCount,
    completedCount,
    totalCount,
    overdueChores,
    filteredTodayChores,
    filteredUpcomingChores,
    filteredCompletedChores,
  } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isToday = (dateStr: string) => {
      try {
        const d = new Date(dateStr);
        d.setHours(0, 0, 0, 0);
        return d.getTime() === today.getTime() || isNaN(d.getTime());
      } catch {
        return true;
      }
    };

    const isMe = (chore: ChoreItem) => {
      if (userId && chore.assignedToId === userId) return true;
      if (!chore.assignedToName) return false;
      return (
        chore.assignedToName.toLowerCase() === currentUserName.toLowerCase() ||
        chore.assignedToName.toLowerCase().includes('you')
      );
    };

    // Raw metrics
    const all = chores.length;
    const mine = chores.filter((c) => getChoreStatus(c, today) !== 'COMPLETED' && isMe(c)).length;
    const dueToday = chores.filter(
      (c) => getChoreStatus(c, today) !== 'COMPLETED' && isToday(c.nextDue)
    ).length;
    const urgent = chores.filter(
      (c) => getChoreStatus(c, today) !== 'COMPLETED' && c.priority === 'HIGH'
    ).length;
    const completed = chores.filter((c) => getChoreStatus(c, today) === 'COMPLETED').length;

    // Filter application
    let filtered = chores;
    if (filter === 'mine') {
      filtered = chores.filter((c) => isMe(c));
    } else if (filter === 'today') {
      filtered = chores.filter((c) => isToday(c.nextDue) || getChoreStatus(c, today) === 'OVERDUE');
    } else if (filter === 'urgent') {
      filtered = chores.filter((c) => c.priority === 'HIGH');
    }

    const overdueList: ChoreItem[] = [];
    const todayList: ChoreItem[] = [];
    const upcomingList: ChoreItem[] = [];
    const completedList: ChoreItem[] = [];

    // Bucket filtered chores using ChoreStatus
    filtered.forEach((chore) => {
      const status = getChoreStatus(chore, today);
      if (status === 'COMPLETED') {
        completedList.push(chore);
      } else if (celebratingChoreIds.has(chore.choreId)) {
        // Hold briefly in today's column during celebratory stamp animation before rolling over
        todayList.push(chore);
      } else if (status === 'OVERDUE') {
        overdueList.push(chore);
        todayList.push(chore); // Group overdue into today's action block for attention
      } else if (isToday(chore.nextDue)) {
        todayList.push(chore);
      } else {
        upcomingList.push(chore);
      }
    });

    // Include recurring chore completion history from the past 48 hours
    const cutoff48h = today.getTime() - 48 * 60 * 60 * 1000;
    const oneOffCompletedIds = new Set(completedList.map((c) => c.choreId));
    const choresById = new Map(chores.map((c) => [c.choreId, c]));
    const latestUnstampAssignedIds = new Set<string>();

    const historyCompletedItems: ChoreItem[] = activityFeed
      .filter((act) => {
        if (act.type !== 'CHORE_COMPLETED') return false;
        const createdMs = new Date(act.createdAt).getTime();
        if (Number.isNaN(createdMs) || createdMs < cutoff48h) return false;
        const metaChoreId = typeof act.metadata?.choreId === 'string' ? act.metadata.choreId : null;
        if (metaChoreId && oneOffCompletedIds.has(metaChoreId) && !act.metadata?.rolledOver) {
          return false;
        }
        return true;
      })
      .map((act) => {
        const metaChoreId =
          typeof act.metadata?.choreId === 'string' ? act.metadata.choreId : undefined;
        const matchingChore = metaChoreId ? choresById.get(metaChoreId) : undefined;
        const canUnstamp =
          Boolean(metaChoreId && matchingChore) && !latestUnstampAssignedIds.has(metaChoreId!);
        if (canUnstamp && metaChoreId) {
          latestUnstampAssignedIds.add(metaChoreId);
        }

        return {
          choreId: metaChoreId || `history-${act.id}`,
          historyEntryId: `history-${act.id}`,
          sourceChoreId: metaChoreId,
          canUnstamp,
          description:
            (typeof act.metadata?.choreDescription === 'string' && act.metadata.choreDescription) ||
            act.title.replace(/^stamped\s+/i, ''),
          frequency: (act.metadata?.frequency as ChoreFrequency) || 'weekly',
          nextDue: act.createdAt,
          completed: true,
          completedAt: act.createdAt,
          householdId: activeHouseholdId,
          assignedToId: act.user?.userId || null,
          assignedToName: act.user?.name || 'Flatmate',
          priority: 'MEDIUM' as ChorePriority,
          karma: typeof act.metadata?.karma === 'number' ? act.metadata.karma : undefined,
          rolledOver: Boolean(act.metadata?.rolledOver),
          isHistoryEntry: true,
        };
      });

    const mergedCompletedList = [...completedList, ...historyCompletedItems].sort((a, b) => {
      const bTime = new Date(b.completedAt || b.nextDue).getTime();
      const aTime = new Date(a.completedAt || a.nextDue).getTime();
      return bTime - aTime;
    });

    // Compute separate global overdue for alert banner regardless of active filter
    const globalOverdue = chores.filter(
      (c) => !celebratingChoreIds.has(c.choreId) && getChoreStatus(c, today) === 'OVERDUE'
    );

    return {
      allCount: all,
      mineCount: mine,
      todayCount: dueToday,
      urgentCount: urgent,
      completedCount: Math.max(completed, mergedCompletedList.length),
      totalCount: all,
      overdueChores: globalOverdue,
      filteredTodayChores: todayList,
      filteredUpcomingChores: upcomingList,
      filteredCompletedChores: mergedCompletedList,
    };
  }, [
    chores,
    activityFeed,
    filter,
    currentUserName,
    userId,
    celebratingChoreIds,
    activeHouseholdId,
  ]);

  // Actions
  const handleToggleChore = async (chore: ChoreItem) => {
    if (!activeHouseholdId) return;
    const targetChoreId = chore.sourceChoreId || chore.choreId;
    const nextCompleted = !chore.completed;

    if (nextCompleted) {
      setCelebratingChoreIds((prev) => new Set(prev).add(targetChoreId));
    }

    try {
      const updatedChore = await toggleMutation.mutateAsync({
        choreId: targetChoreId,
        householdId: activeHouseholdId,
        updates: { completed: nextCompleted },
      });

      if (nextCompleted) {
        const isRolledOver =
          updatedChore && updatedChore.completed === false && updatedChore.nextDue;
        if (isRolledOver) {
          const t1 = setTimeout(() => {
            setCelebratingChoreIds((prev) => {
              const next = new Set(prev);
              next.delete(targetChoreId);
              return next;
            });
            setRecentlyRolledChoreIds((prev) => new Set(prev).add(targetChoreId));
            const t2 = setTimeout(() => {
              setRecentlyRolledChoreIds((prev) => {
                const next = new Set(prev);
                next.delete(targetChoreId);
                return next;
              });
            }, 2500);
            timersRef.current.push(t2);
          }, 650);
          timersRef.current.push(t1);

          const nextDueLabel = new Date(updatedChore.nextDue).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          });
          toast.success(`"${chore.description}" stamped! Next cycle: ${nextDueLabel}`);
        } else {
          setCelebratingChoreIds((prev) => {
            const next = new Set(prev);
            next.delete(targetChoreId);
            return next;
          });
          toast.success(`Chore completed!`);
        }
      } else {
        toast.info(`Chore reopened`);
      }
    } catch {
      if (nextCompleted) {
        setCelebratingChoreIds((prev) => {
          const next = new Set(prev);
          next.delete(targetChoreId);
          return next;
        });
      }
      toast.error('Failed to update chore status');
    }
  };

  const handleDeleteChore = async (choreId: string) => {
    if (!activeHouseholdId) return;
    try {
      await deleteMutation.mutateAsync({
        choreId,
        householdId: activeHouseholdId,
      });
      toast.success('Chore removed from household board');
    } catch {
      toast.error('Failed to delete chore');
    }
  };

  const handlePinFastTask = async (task: {
    description: string;
    assignedToId: string | null;
    assignedToName: string;
    frequency: ChoreFrequency;
    priority: ChorePriority;
    nextDue: string;
  }) => {
    if (!activeHouseholdId) {
      toast.error('Please select an active household');
      return;
    }

    try {
      await createMutation.mutateAsync({
        description: task.description,
        assignedToId: task.assignedToId,
        frequency: task.frequency,
        priority: task.priority,
        nextDue: task.nextDue,
        completed: false,
        householdId: activeHouseholdId,
        notes: `Pinned to whiteboard by ${currentUserName}`,
      });
      toast.success(`Added "${task.description}" to the household board`);
    } catch {
      toast.error('Failed to pin chore to the board');
    }
  };

  const handleSendNudge = (chore: ChoreItem) => {
    const name = chore.assignedToName || 'Flatmate';
    toast.success(`Reminder sent to ${name} for "${chore.description}"`);
  };

  const handleConfirmSwap = (chore: ChoreItem, targetFlatmateName: string) => {
    toast.success(`Swap request sent to ${targetFlatmateName} for "${chore.description}"`);
  };

  const handleTakeOverChore = async (chore: ChoreItem) => {
    if (!activeHouseholdId) return;
    try {
      await toggleMutation.mutateAsync({
        choreId: chore.choreId,
        householdId: activeHouseholdId,
        updates: {
          assignedToId: userId || undefined, // Assign to current user
        },
      });
      toast.success(`You took over "${chore.description}"`);
    } catch {
      toast.error('Failed to take over chore');
    }
  };

  if (!activeHouseholdId) {
    return (
      <div className="max-w-md mx-auto md:max-w-4xl py-16 text-center space-y-3">
        <Sparkles className="w-10 h-10 text-primary mx-auto opacity-70" />
        <h2 className="text-xl font-extrabold text-foreground">Select a Household</h2>
        <p className="text-sm text-muted-foreground">
          Please select or join a household space to access the shared chores whiteboard.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="w-full space-y-6 py-6 max-w-7xl mx-auto">
        <div className="h-14 w-full rounded-2xl bg-surface-container animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 rounded-2xl bg-surface-container animate-pulse" />
          <div className="lg:col-span-4 h-96 rounded-2xl bg-surface-container animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="w-full py-12 text-center space-y-3 max-w-md mx-auto">
        <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
        <p className="text-destructive font-bold text-base">Failed to load household chores.</p>
        <p className="text-muted-foreground text-xs">
          Please verify your connection and try again.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-28 animate-in fade-in duration-300">
      {/* 1. Header Sub-bar & Context Bar */}
      <ChoresSubHeader
        cycleRange={cycleRange}
        onOpenDutyCharter={() => setIsDutyCharterOpen(true)}
        onOpenAddChore={() => setIsAddDialogOpen(true)}
      />

      {/* 2. Zero-Guilt Filter Bar & Harmony Health Meter */}
      <HarmonyHealthMeter
        activeFilter={filter}
        onFilterChange={setFilter}
        allCount={allCount}
        mineCount={mineCount}
        todayCount={todayCount}
        urgentCount={urgentCount}
        completedCount={completedCount}
        totalCount={totalCount}
      />

      {/* 3. Overdue Gentle Urgency Alert Banner */}
      <OverdueUrgencyAlert overdueChores={overdueChores} onSendNudge={handleSendNudge} />

      {/* 4. Bento Core Grid: 2-Column Split (66% Left / 34% Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Chronological Timeline Board (8 cols desktop) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <WhiteboardTimelineBoard
            todayChores={filteredTodayChores}
            upcomingChores={filteredUpcomingChores}
            completedChores={filteredCompletedChores}
            celebratingChoreIds={celebratingChoreIds}
            recentlyRolledChoreIds={recentlyRolledChoreIds}
            currentUserName={currentUserName}
            currentUserId={userId}
            isAdmin={isHouseholdAdmin}
            onToggleChore={handleToggleChore}
            onDeleteChore={handleDeleteChore}
            onRequestSwap={(chore) => setSwapModalChore(chore)}
            onTakeOverChore={handleTakeOverChore}
            onOpenAddChore={() => setIsAddDialogOpen(true)}
          />
        </div>

        {/* Right Column: Fast Task Creation & Fridge Standings (4 cols desktop) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <FastTaskCreatorDock
            currentUserName={currentUserName}
            currentUserId={userId}
            members={householdMembers.map((m) => ({
              id: m.userId || m.householdMemberId,
              name: m.user?.name || 'Flatmate',
            }))}
            isSubmitting={createMutation.isPending}
            onPinTask={handlePinFastTask}
          />

          <FridgeMagnetStandings
            currentUserName={currentUserName}
            chores={chores}
            onOpenDutyCharter={() => setIsDutyCharterOpen(true)}
          />
        </div>
      </div>

      {/* Mobile Floating Action Button (FAB) */}
      <Button
        type="button"
        size="icon"
        onClick={() => setIsAddDialogOpen(true)}
        aria-label="Add new household chore"
        className="fixed bottom-24 lg:bottom-8 right-4 sm:right-6 w-14 h-14 min-w-[56px] min-h-[56px] bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl shadow-xl flex items-center justify-center z-40 active:scale-95 transition-all cursor-pointer group"
      >
        <Plus className="w-7 h-7 stroke-[2.5] group-hover:rotate-90 transition-transform duration-200" />
      </Button>

      {/* Interactive Modals */}
      <SwapDutyModal
        open={!!swapModalChore}
        chore={swapModalChore}
        onClose={() => setSwapModalChore(null)}
        onConfirmSwap={handleConfirmSwap}
      />

      <DutyCharterModal open={isDutyCharterOpen} onClose={() => setIsDutyCharterOpen(false)} />

      <AddChoreDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        householdId={activeHouseholdId}
      />
    </div>
  );
}
export default Chores;
