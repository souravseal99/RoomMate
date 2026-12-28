import { useState, useMemo } from 'react';
import { CheckCircle2, Clock, Flame, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { getCurrentUserId } from '@/utils/jwt';
import {
  useHouseholdChoresQuery,
  useDutyPunchcardQuery,
  useToggleChoreMutation,
} from '@/hooks/queries/useChoreQueries';
import type { ChoreItem, ChoreToggleResponse, WeekDayDutyMetric } from '@/types/choreTypes';
import { ActiveDutyStampCard } from './punchcard/ActiveDutyStampCard';
import { CompletedDutyCard } from './punchcard/CompletedDutyCard';
import { DutyRhythmTracker } from './punchcard/DutyRhythmTracker';
import { NextDutyCard } from './punchcard/NextDutyCard';
import { DEFAULT_WEEK_DAYS, formatChoreDue } from './punchcard/punchcardUtils';

interface DutyStampPunchcardProps {
  urgentChore?: ChoreItem;
}

export function DutyStampPunchcard({ urgentChore }: Readonly<DutyStampPunchcardProps>) {
  const { activeHouseholdId, householdMembers = [] } = useHousehold();
  const { name: currentUserName, userId: authUserId } = useAuth();
  const currentUserId = authUserId || getCurrentUserId();
  const isHouseholdAdmin = householdMembers.some(
    (member) => member.userId === currentUserId && member.role === 'ADMIN'
  );
  const canManageChore = (chore: ChoreItem | null | undefined) =>
    !!chore && (isHouseholdAdmin || (!!currentUserId && chore.assignedToId === currentUserId));

  const { data: punchcardData } = useDutyPunchcardQuery(activeHouseholdId);
  const { data: fallbackChores = [] } = useHouseholdChoresQuery(activeHouseholdId);

  const toggleChoreMutation = useToggleChoreMutation();
  const [stampedIds, setStampedIds] = useState<Set<string>>(new Set());
  const [choreToUnstamp, setChoreToUnstamp] = useState<ChoreItem | null>(null);

  const incompleteChores = useMemo(
    () =>
      fallbackChores
        .filter((c) => !c.completed)
        .sort((a, b) => {
          if (a.priority === 'HIGH' && b.priority !== 'HIGH') return -1;
          if (b.priority === 'HIGH' && a.priority !== 'HIGH') return 1;
          return new Date(a.nextDue).getTime() - new Date(b.nextDue).getTime();
        }),
    [fallbackChores]
  );

  const completedChores = useMemo(
    () => fallbackChores.filter((c) => c.completed),
    [fallbackChores]
  );

  const activeChore = urgentChore || punchcardData?.activeChore || incompleteChores[0] || null;
  const nextChore =
    punchcardData?.nextChore ||
    incompleteChores.find((c) => c.choreId !== activeChore?.choreId) ||
    null;
  const recentlyCompletedChore = punchcardData?.recentCompletedChore || completedChores[0] || null;

  const isCard1Stamped = activeChore
    ? stampedIds.has(activeChore.choreId) || activeChore.completed
    : false;

  const releaseStampedId = (choreId: string) => {
    setStampedIds((prev) => {
      const next = new Set(prev);
      next.delete(choreId);
      return next;
    });
  };

  const handleStampDuty = (choreToStamp?: ChoreItem | null) => {
    const target = choreToStamp || activeChore;
    if (!target || !canManageChore(target)) return;

    if (target.completed || stampedIds.has(target.choreId)) {
      setChoreToUnstamp(target);
      return;
    }

    setStampedIds((prev) => new Set(prev).add(target.choreId));

    if (!activeHouseholdId) {
      toast.success('Duty completed and verified!', {
        icon: <Sparkles className="w-4 h-4 text-emerald-500" />,
      });
      return;
    }

    toggleChoreMutation.mutate(
      { choreId: target.choreId, householdId: activeHouseholdId, updates: { completed: true } },
      {
        onSuccess: (response: ChoreToggleResponse | undefined) => {
          if (response?.rolledOver && response?.nextDue) {
            const karmaSuffix = response.karmaEarned ? ` (+${response.karmaEarned} karma)` : '';
            toast.success(
              `Duty completed! Next cycle: ${formatChoreDue(response.nextDue)}${karmaSuffix}`,
              { icon: <Sparkles className="w-4 h-4 text-emerald-500" /> }
            );
            window.setTimeout(() => releaseStampedId(target.choreId), 1200);
            return;
          }
          toast.success('Duty completed and verified!', {
            icon: <Sparkles className="w-4 h-4 text-emerald-500" />,
          });
        },
        onError: () => {
          releaseStampedId(target.choreId);
          toast.error('Failed to stamp chore.');
        },
      }
    );
  };

  const handleConfirmUnstamp = () => {
    if (!choreToUnstamp || !canManageChore(choreToUnstamp)) return;
    const { choreId, description } = choreToUnstamp;

    const finalizeUnstamp = () => {
      releaseStampedId(choreId);
      toast.success(`Unstamped "${description}". Duty marked as pending.`, {
        icon: <RotateCcw className="w-4 h-4 text-primary" />,
      });
      setChoreToUnstamp(null);
    };

    if (!activeHouseholdId) {
      finalizeUnstamp();
      return;
    }

    toggleChoreMutation.mutate(
      { choreId, householdId: activeHouseholdId, updates: { completed: false } },
      {
        onSuccess: finalizeUnstamp,
        onError: () => toast.error('Failed to unstamp duty. Please try again.'),
      }
    );
  };

  const rhythmTotal = punchcardData?.rhythm.totalCount ?? fallbackChores.length;
  const rhythmCompleted = punchcardData?.rhythm.completedCount ?? completedChores.length;
  const rhythmPercent =
    punchcardData?.rhythm.rhythmPercent ??
    (rhythmTotal > 0 ? Math.min(Math.round((rhythmCompleted / rhythmTotal) * 100), 100) : 0);
  const streakLabel =
    punchcardData?.streak.streakLabel ||
    (rhythmCompleted > 0 ? `${rhythmCompleted}-Duty Streak` : 'House Streak');

  const todayIndex = (new Date().getDay() + 6) % 7;
  const weekDays: WeekDayDutyMetric[] = useMemo(() => {
    if (punchcardData?.rhythm.weekDays && punchcardData.rhythm.weekDays.length === 7) {
      return punchcardData.rhythm.weekDays;
    }
    return DEFAULT_WEEK_DAYS.map((day, idx) => ({
      day,
      date: `fallback-${idx}`,
      isToday: idx === todayIndex,
      status: idx < todayIndex ? 'completed' : idx === todayIndex ? 'pending' : 'rest',
      completedCount: idx < todayIndex ? 1 : 0,
      totalCount: 1,
    }));
  }, [punchcardData?.rhythm.weekDays, todayIndex]);

  const isActiveAssignedToMe =
    !!currentUserId && !!activeChore && activeChore.assignedToId === currentUserId;
  const activeAssigneeLabel = isActiveAssignedToMe
    ? `${activeChore?.assignedToName || currentUserName || 'You'} (You)`
    : activeChore?.assignedToName || 'Flatmate';
  const isNextAssignedToMe =
    !!currentUserId && !!nextChore && nextChore.assignedToId === currentUserId;
  const hasNoChores =
    !activeChore && !nextChore && !recentlyCompletedChore && fallbackChores.length === 0;

  return (
    <Card
      aria-label="Duty Stamp Card & Rotation"
      className="bg-card rounded-2xl p-5 sm:p-6 border border-border shadow-xs select-none flex flex-col gap-3"
    >
      <CardHeader className="p-0 flex flex-row items-center justify-between border-b border-border/60 pb-2.5 !pb-2.5 space-y-0 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs shrink-0">
            <CheckCircle2 className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </div>
          <CardTitle>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground font-display truncate">
              Duty Stamp Card
            </h2>
          </CardTitle>
        </div>
        <Badge
          variant="outline"
          className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-primary/10 border border-primary/20 text-primary text-xs font-bold font-mono shrink-0"
        >
          <Flame className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>{streakLabel}</span>
        </Badge>
      </CardHeader>

      <CardContent className="p-0 space-y-3">
        <p className="text-muted-foreground text-xs leading-relaxed font-body">
          Rotational duties. Stamp complete to log duty verification.
        </p>

        {hasNoChores ? (
          <div className="p-5 rounded-xl border border-dashed border-border bg-muted/20 text-center space-y-2">
            <CheckCircle2 className="w-7 h-7 text-muted-foreground/60 mx-auto" />
            <p className="text-xs font-semibold text-foreground">No rotational duties scheduled</p>
            <p className="text-[11px] text-muted-foreground">
              Add chores in the Chores tab to start tracking flat duties and rotation.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeChore ? (
              <ActiveDutyStampCard
                chore={activeChore}
                assigneeLabel={activeAssigneeLabel}
                isStamped={isCard1Stamped}
                canManage={canManageChore(activeChore)}
                isPending={toggleChoreMutation.isPending}
                onStampOrUnstamp={(chore) =>
                  isCard1Stamped ? setChoreToUnstamp(chore) : handleStampDuty(chore)
                }
              />
            ) : null}

            {nextChore ? (
              <NextDutyCard
                chore={nextChore}
                isAssignedToMe={isNextAssignedToMe}
                canManage={canManageChore(nextChore)}
                isStamped={stampedIds.has(nextChore.choreId)}
                isPending={toggleChoreMutation.isPending}
                onStamp={handleStampDuty}
              />
            ) : incompleteChores.length <= 1 && completedChores.length > 0 ? (
              <div className="p-3 sm:p-3.5 rounded-xl bg-muted/20 border border-border/60 flex items-center gap-2.5 text-muted-foreground">
                <Clock className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs">All other duties up to date! Great rotation rhythm.</span>
              </div>
            ) : null}

            {recentlyCompletedChore ? (
              <CompletedDutyCard
                chore={recentlyCompletedChore}
                canManage={canManageChore(recentlyCompletedChore)}
                onUnstampRequest={setChoreToUnstamp}
              />
            ) : (
              <div className="p-2.5 px-3 rounded-xl bg-muted/20 border border-dashed border-border/60 flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="w-4 h-4 text-emerald-500/70 shrink-0" />
                <span className="text-xs">
                  Complete your first chore to verify duty and flat rotation!
                </span>
              </div>
            )}
          </div>
        )}

        <DutyRhythmTracker
          rhythmCompleted={rhythmCompleted}
          rhythmTotal={rhythmTotal}
          rhythmPercent={rhythmPercent}
          weekDays={weekDays}
          nextRotationNote={punchcardData?.nextRotationNote}
          nextChore={nextChore}
        />
      </CardContent>

      <AlertDialog
        open={!!choreToUnstamp}
        onOpenChange={(open) => !open && setChoreToUnstamp(null)}
      >
        <AlertDialogContent className="bg-card text-foreground border-border max-w-md rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto overflow-x-hidden">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-bold text-base flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-primary" />
              Unstamp Duty Verification?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
              Are you sure you want to mark{' '}
              <strong className="text-foreground font-semibold">
                "{choreToUnstamp?.description}"
              </strong>{' '}
              as incomplete? This will revert its verified status and return it to active flat
              duties.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2 pt-2">
            <AlertDialogCancel className="rounded-xl text-xs font-semibold cursor-pointer">
              Keep Stamped
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmUnstamp}
              disabled={toggleChoreMutation.isPending}
              className="rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              {toggleChoreMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : null}
              <span>Yes, Unstamp Duty</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export default DutyStampPunchcard;
