import { RotateCw, ArrowRight, Trophy, Flame, Users } from 'lucide-react';
import type { ChoreItem } from '@/types/choreTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getInitials } from '@/utils/utils';

interface FlatmateScore {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  completedText: string;
  dutyBadge: string;
  statusText: string;
  statusColor: string;
}

interface FridgeMagnetStandingsProps {
  currentUserName?: string;
  currentUserId?: string | null;
  members?: Array<{ id: string; name: string }>;
  chores?: ChoreItem[];
  onOpenDutyCharter: () => void;
}

export function FridgeMagnetStandings({
  currentUserName = 'You',
  currentUserId,
  members = [],
  chores = [],
  onOpenDutyCharter,
}: FridgeMagnetStandingsProps) {
  const totalCompleted = chores.filter((c) => c.completed).length;

  const roster: FlatmateScore[] = members.map((member, index) => {
    const isSelf = !!currentUserId && member.id === currentUserId;
    const displayName = isSelf ? `${member.name || currentUserName} (You)` : member.name;
    const memberChores = chores.filter(
      (c) =>
        c.assignedToId === member.id ||
        (member.name && c.assignedToName?.toLowerCase() === member.name.toLowerCase())
    );
    const doneCount = memberChores.filter((c) => c.completed).length;
    const pendingChores = memberChores.filter((c) => !c.completed);
    const pendingCount = pendingChores.length;

    const hasHigh = pendingChores.some((c) => c.priority === 'HIGH');

    return {
      id: member.id,
      name: displayName,
      initials: getInitials(member.name || 'FM'),
      avatarBg: isSelf
        ? 'bg-primary text-primary-foreground'
        : index % 2 === 0
          ? 'bg-secondary text-secondary-foreground'
          : 'bg-surface-container-high text-foreground',
      completedText: `${doneCount} finished • ${pendingCount} pending`,
      dutyBadge:
        pendingCount > 0
          ? `${pendingCount} Turn${pendingCount === 1 ? '' : 's'} Left`
          : doneCount > 0
            ? 'All Set'
            : 'Standby',
      statusText: hasHigh
        ? 'High Priority'
        : pendingCount > 0
          ? 'On Track'
          : doneCount > 0
            ? 'Done'
            : 'Active',
      statusColor: hasHigh
        ? 'text-destructive font-bold'
        : pendingCount === 0 && doneCount > 0
          ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
          : isSelf
            ? 'text-primary font-bold'
            : 'text-muted-foreground font-semibold',
    };
  });

  return (
    <Card className="bg-card p-5 rounded-2xl border-border/70 shadow-xs flex flex-col gap-4">
      {/* Header */}
      <CardHeader className="p-0 flex flex-row items-center justify-between border-b border-border/50 pb-3 space-y-0 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </span>
          <CardTitle className="font-display font-bold text-sm sm:text-base text-foreground truncate">
            <h2>Fridge Magnet Standings</h2>
          </CardTitle>
        </div>
        <Badge
          variant="outline"
          className="text-[10px] font-extrabold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full border-primary/25 flex items-center gap-1 font-mono tabular-nums shrink-0"
        >
          <Flame className="w-3 h-3 fill-primary text-primary" aria-hidden="true" />
          {totalCompleted} DONE
        </Badge>
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-4">
        {/* Flatmate Roster Rows */}
        {roster.length === 0 ? (
          <div className="p-4 rounded-xl bg-surface-container-low/60 border border-dashed border-border/50 text-center text-xs text-muted-foreground flex flex-col items-center gap-1.5">
            <Users className="w-5 h-5 text-muted-foreground/60" aria-hidden="true" />
            <span>No flatmate roster available yet.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {roster.map((flatmate) => (
              <div
                key={flatmate.id}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low/60 border border-border/40 hover:bg-surface-container-low transition-colors gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarFallback className={`text-xs font-bold ${flatmate.avatarBg}`}>
                      {flatmate.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col min-w-0">
                    <span className="font-display font-semibold text-xs sm:text-sm text-foreground truncate">
                      {flatmate.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate tabular-nums">
                      {flatmate.completedText}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0 pl-2">
                  <span className={`text-xs tabular-nums ${flatmate.statusColor}`}>
                    {flatmate.dutyBadge}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {flatmate.statusText}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sunday Auto-Rota Card */}
        <Card className="p-4 rounded-xl bg-surface-container text-foreground flex flex-col gap-2 border-border/50 shadow-none">
          <div className="flex items-center gap-2">
            <RotateCw className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <h3 className="font-display font-bold text-xs sm:text-sm">Sunday Auto-Rota Switch</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            Next weekly chore shuffle happens Sunday during coffee at 10:00 AM. Any unfinished tasks
            roll forward smoothly.
          </p>
          <Button
            type="button"
            variant="ghost"
            onClick={onOpenDutyCharter}
            className="text-xs text-primary font-bold hover:underline hover:bg-transparent inline-flex items-center gap-1 self-start px-0 min-h-[44px] h-auto cursor-pointer"
          >
            <span>View Household Chore Charter</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        </Card>
      </CardContent>
    </Card>
  );
}

export default FridgeMagnetStandings;
