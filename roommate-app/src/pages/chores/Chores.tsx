import { useState, useMemo } from 'react';
import { Plus, Sparkles, AlertCircle } from 'lucide-react';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { toast } from 'sonner';
import {
  useHouseholdChoresQuery,
  useToggleChoreMutation,
  useDeleteChoreMutation,
  useCreateChoreMutation,
  useNudgeChoreMutation,
} from '@/hooks/queries/useChoreQueries';
import {
  ChoresSubHeader,
  type ChoreFilterOption,
  WhiteboardTimelineBoard,
  FastTaskCreatorDock,
  FridgeMagnetStandings,
  SwapDutyModal,
  DutyCharterModal,
  AddChoreDialog,
} from '@/components/chores';
import { Button } from '@/components/ui/button';
import FridgePosterPrintView from '@/components/chores/FridgePosterPrintView';
import type { ChoreItem, ChoreFrequency, ChorePriority } from '@/types/choreTypes';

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

  // Queries & Mutations
  const {
    data: chores = [],
    isLoading,
    isError,
    refetch,
  } = useHouseholdChoresQuery(activeHouseholdId);
  const toggleMutation = useToggleChoreMutation();
  const deleteMutation = useDeleteChoreMutation();
  const createMutation = useCreateChoreMutation();
  const nudgeMutation = useNudgeChoreMutation();

  // Cycle range display (computed from current week)
  const cycleRange = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // Monday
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

    const isPastDue = (dateStr: string) => {
      try {
        const d = new Date(dateStr);
        d.setHours(0, 0, 0, 0);
        return d < today;
      } catch {
        return false;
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

    // Raw metrics (include overdue in Due Today so stat matches visible Due Today list)
    const all = chores.length;
    const mine = chores.filter((c) => !c.completed && isMe(c)).length;
    const dueToday = chores.filter(
      (c) => !c.completed && (isToday(c.nextDue) || isPastDue(c.nextDue))
    ).length;
    const urgent = chores.filter((c) => !c.completed && c.priority === 'HIGH').length;
    const completed = chores.filter((c) => c.completed).length;

    // Filter application
    let filtered = chores;
    if (filter === 'mine') {
      filtered = chores.filter((c) => isMe(c));
    } else if (filter === 'today') {
      filtered = chores.filter((c) => isToday(c.nextDue) || isPastDue(c.nextDue));
    } else if (filter === 'urgent') {
      filtered = chores.filter((c) => c.priority === 'HIGH');
    }

    const overdueList: ChoreItem[] = [];
    const todayList: ChoreItem[] = [];
    const upcomingList: ChoreItem[] = [];
    const completedList: ChoreItem[] = [];

    // Bucket filtered chores
    filtered.forEach((chore) => {
      if (chore.completed) {
        completedList.push(chore);
      } else if (isPastDue(chore.nextDue)) {
        overdueList.push(chore);
        todayList.push(chore); // Group overdue into today's action block for attention
      } else if (isToday(chore.nextDue)) {
        todayList.push(chore);
      } else {
        upcomingList.push(chore);
      }
    });

    // Compute separate global overdue for alert banner regardless of active filter
    const globalOverdue = chores.filter((c) => !c.completed && isPastDue(c.nextDue));

    return {
      allCount: all,
      mineCount: mine,
      todayCount: dueToday,
      urgentCount: urgent,
      completedCount: completed,
      totalCount: all,
      overdueChores: globalOverdue,
      filteredTodayChores: todayList,
      filteredUpcomingChores: upcomingList,
      filteredCompletedChores: completedList,
    };
  }, [chores, filter, currentUserName, userId]);

  // Actions
  const handleToggleChore = async (chore: ChoreItem) => {
    if (!activeHouseholdId) return;
    const nextCompleted = !chore.completed;
    try {
      const response = await toggleMutation.mutateAsync({
        choreId: chore.choreId,
        householdId: activeHouseholdId,
        updates: { completed: nextCompleted },
      });
      const undoAction = {
        label: 'Undo',
        onClick: () => {
          toggleMutation.mutate(
            {
              choreId: chore.choreId,
              householdId: activeHouseholdId,
              updates: { completed: chore.completed },
            },
            { onError: () => toast.error('Could not undo chore update') }
          );
        },
      };

      if (response?.rolledOver && response?.nextDue) {
        const nextDate = new Date(response.nextDue).toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        });
        const karmaText = response.karmaEarned ? ` (+${response.karmaEarned} karma)` : '';
        toast.success(`"${chore.description}" completed! Next cycle: ${nextDate}${karmaText}`, {
          action: undoAction,
        });
      } else if (nextCompleted) {
        toast.success('Chore completed!', { action: undoAction });
      } else {
        toast.info('Chore reopened', { action: undoAction });
      }
    } catch {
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
    if (!chore.assignedToId || chore.assignedToId === userId) return;
    const targetName = chore.assignedToName || 'Flatmate';
    nudgeMutation.mutate({
      choreId: chore.choreId,
      householdId: activeHouseholdId,
      targetName,
    });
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
      <div
        aria-busy="true"
        aria-label="Loading household chores"
        className="w-full max-w-[1220px] mx-auto space-y-6 py-6"
      >
        <div className="h-14 w-full rounded-xl bg-surface-container motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 h-44 rounded-xl bg-surface-container motion-safe:animate-pulse" />
          <div className="lg:col-span-6 h-44 rounded-xl bg-surface-container motion-safe:animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 h-96 rounded-xl bg-surface-container motion-safe:animate-pulse" />
          <div className="lg:col-span-6 h-96 rounded-xl bg-surface-container motion-safe:animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="w-full py-12 text-center space-y-3 max-w-md mx-auto bg-card border border-border rounded-xl p-6"
      >
        <AlertCircle className="w-8 h-8 text-destructive mx-auto" aria-hidden="true" />
        <p className="text-destructive font-semibold text-base font-display">
          Failed to load household chores.
        </p>
        <p className="text-muted-foreground text-xs">
          Please verify your connection and try again.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void refetch()}
          className="min-h-11 px-4 rounded-lg text-sm font-medium cursor-pointer"
        >
          Retry
        </Button>
      </div>
    );
  }

  const mappedMembers = householdMembers.map((m) => ({
    id: m.userId || m.householdMemberId,
    name: m.user?.name || 'Flatmate',
  }));

  const focusChore =
    overdueChores[0] || filteredTodayChores[0] || filteredUpcomingChores[0] || null;
  const focusDueLabel = overdueChores[0]
    ? 'Overdue'
    : filteredTodayChores[0]
      ? 'Due Today'
      : 'Upcoming';
  const focusProgressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const canRemindFocus = Boolean(focusChore?.assignedToId && focusChore.assignedToId !== userId);

  return (
    <div className="w-full max-w-[1220px] mx-auto space-y-6 pb-32 md:pb-20 motion-safe:animate-in motion-safe:fade-in duration-300">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`Chores hub loaded. ${completedCount} of ${totalCount} chores completed. ${overdueChores.length} overdue.`}
      </div>

      {/* 1. Header Sub-bar (all 3 actions inline per Stitch Refined B2) */}
      <ChoresSubHeader
        householdName={activeHousehold?.name}
        cycleRange={cycleRange}
        printTrigger={
          activeHousehold ? (
            <FridgePosterPrintView
              key={activeHouseholdId}
              household={activeHousehold}
              chores={chores}
            />
          ) : undefined
        }
        onOpenDutyCharter={() => setIsDutyCharterOpen(true)}
        onOpenAddChore={() => setIsAddDialogOpen(true)}
      />

      {/* 2. Stitch Chores Refined B2 Top Row: 6/6 Focus Card + Cycle Completion Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Focus Chore Card */}
        <article
          aria-label="Focus chore"
          className="lg:col-span-6 bg-surface-container/60 border border-border rounded-xl p-5 flex flex-col justify-between gap-4 min-w-0"
        >
          {focusChore ? (
            <>
              <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-border bg-card text-xs font-medium text-foreground">
                    Your Next Duty
                  </span>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    {focusDueLabel}
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-foreground truncate">
                  {focusChore.description}
                </h2>
                <p className="text-xs text-muted-foreground truncate">
                  {focusChore.assignedToName || 'Unassigned'} · {focusChore.frequency}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                  type="button"
                  onClick={() => void handleToggleChore(focusChore)}
                  disabled={toggleMutation.isPending}
                  className="rm-press min-h-11 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  Mark done now
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSwapModalChore(focusChore)}
                  className="rm-press min-h-11 px-4 rounded-lg border-border bg-card text-foreground text-xs font-medium hover:bg-surface-container-high cursor-pointer"
                >
                  Request Swap
                </Button>
                {canRemindFocus && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={nudgeMutation.isPending}
                    onClick={() => handleSendNudge(focusChore)}
                    className="rm-press min-h-11 px-4 rounded-lg border-border bg-card text-foreground text-xs font-medium hover:bg-surface-container-high cursor-pointer"
                  >
                    {nudgeMutation.isPending ? 'Sending…' : 'Send reminder'}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="my-auto py-4 space-y-1">
              <h2 className="font-display text-lg font-semibold text-foreground">
                All chores caught up
              </h2>
              <p className="text-xs text-muted-foreground">No urgent chores pending right now.</p>
            </div>
          )}
        </article>

        {/* Right: Cycle Completion Card */}
        <article
          aria-label="Cycle completion"
          className="lg:col-span-6 bg-card border border-border rounded-xl p-5 flex flex-col justify-between gap-4 min-w-0"
        >
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-xs font-medium text-muted-foreground">Cycle completion</span>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-foreground tabular-nums">
                  {focusProgressPct}% done
                </p>
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container border border-border text-xs font-medium text-foreground shrink-0">
                {completedCount > 0 ? 'Streak Active' : 'Getting Started'}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={focusProgressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Weekly chore completion"
              className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden"
            >
              <div
                className="h-full bg-primary rounded-full motion-safe:transition-[width] motion-safe:duration-300"
                style={{ width: `${focusProgressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
              <span>
                {completedCount} of {totalCount} chores completed
              </span>
              <span>
                {completedCount}/{totalCount}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
            <div className="rounded-lg border border-border bg-surface-container/50 py-2.5 px-2">
              <p className="text-base font-semibold text-foreground">{completedCount}</p>
              <p className="text-xs text-muted-foreground">Done</p>
            </div>
            <div className="rounded-lg border border-border bg-surface-container/50 py-2.5 px-2">
              <p className="text-base font-semibold text-foreground">{todayCount}</p>
              <p className="text-xs text-muted-foreground">Due Today</p>
            </div>
            <div className="rounded-lg border border-border bg-surface-container/50 py-2.5 px-2">
              <p className="text-base font-semibold text-foreground">
                {filteredUpcomingChores.length}
              </p>
              <p className="text-xs text-muted-foreground">Upcoming</p>
            </div>
          </div>
        </article>
      </section>

      {/* 3. Stitch Chores Refined B2 Grid: 6/6 Split (Active House Board Left | Standings above Pin Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Active House Board"
          className="lg:col-span-6 min-w-0 bg-card border border-border rounded-xl p-5 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
            <h2 className="font-display text-base font-semibold text-foreground">
              Active House Board
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {Math.max(0, totalCount - completedCount)} active · {completedCount} done
            </span>
          </div>

          <div
            role="group"
            aria-label="Filter chores"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'all', label: `All (${allCount})` },
                { id: 'mine', label: `Mine (${mineCount})` },
                { id: 'today', label: `Today (${todayCount})` },
                { id: 'urgent', label: `Urgent (${urgentCount})` },
              ] as Array<{ id: ChoreFilterOption; label: string }>
            ).map((pill) => {
              const isActive = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setFilter(pill.id)}
                  className={`rm-press min-h-11 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer tabular-nums ${
                    isActive
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-surface-container text-muted-foreground border-border hover:text-foreground'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <WhiteboardTimelineBoard
            todayChores={filteredTodayChores}
            upcomingChores={filteredUpcomingChores}
            completedChores={filteredCompletedChores}
            currentUserId={userId}
            isAdmin={isHouseholdAdmin}
            onToggleChore={handleToggleChore}
            onDeleteChore={handleDeleteChore}
            onRequestSwap={(chore) => setSwapModalChore(chore)}
            onTakeOverChore={handleTakeOverChore}
            onOpenAddChore={() => setIsAddDialogOpen(true)}
          />
        </section>

        <div className="lg:col-span-6 min-w-0 flex flex-col gap-6">
          <FridgeMagnetStandings
            currentUserName={currentUserName}
            currentUserId={userId}
            members={mappedMembers}
            chores={chores}
            onOpenDutyCharter={() => setIsDutyCharterOpen(true)}
          />

          <FastTaskCreatorDock
            currentUserName={currentUserName}
            currentUserId={userId}
            members={mappedMembers}
            isSubmitting={createMutation.isPending}
            onPinTask={handlePinFastTask}
          />
        </div>
      </div>

      {/* Mobile Floating Action Button (FAB — hidden on desktop where header has Add chore) */}
      <Button
        type="button"
        size="icon"
        onClick={() => setIsAddDialogOpen(true)}
        aria-label="Add new household chore"
        className="rm-press lg:hidden fixed bottom-24 right-4 sm:right-6 w-14 h-14 min-w-14 min-h-14 bg-primary hover:opacity-90 text-primary-foreground rounded-xl shadow-md flex items-center justify-center z-40 transition-opacity cursor-pointer group"
      >
        <Plus
          className="w-7 h-7 stroke-[2.5] motion-safe:group-hover:rotate-90 transition-transform duration-200"
          aria-hidden="true"
        />
      </Button>

      {/* Interactive Modals */}
      <SwapDutyModal
        open={!!swapModalChore}
        chore={swapModalChore}
        members={mappedMembers}
        currentUserId={userId}
        onClose={() => setSwapModalChore(null)}
        onConfirmSwap={handleConfirmSwap}
      />

      <DutyCharterModal
        open={isDutyCharterOpen}
        memberCount={householdMembers.length}
        onClose={() => setIsDutyCharterOpen(false)}
      />

      <AddChoreDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        householdId={activeHouseholdId}
      />
    </div>
  );
}
export default Chores;
