import type { ChoreItem } from '@/types/choreTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getInitials } from '@/utils/utils';

interface FlatmateScore {
  id: string;
  firstName: string;
  initials: string;
  avatarBg: string;
  summary: string;
  badge: string;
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
    const rawName = (isSelf ? member.name || currentUserName : member.name) || 'Flatmate';
    const firstName = rawName.split(' ')[0];
    const memberChores = chores.filter(
      (c) =>
        c.assignedToId === member.id ||
        (member.name && c.assignedToName?.toLowerCase() === member.name.toLowerCase())
    );
    const doneCount = memberChores.filter((c) => c.completed).length;
    const pendingCount = memberChores.filter((c) => !c.completed).length;

    return {
      id: member.id,
      firstName,
      initials: getInitials(rawName),
      avatarBg: isSelf
        ? 'bg-primary text-primary-foreground'
        : index % 2 === 0
          ? 'bg-secondary text-secondary-foreground'
          : 'bg-surface-container-high text-foreground',
      summary: `${doneCount} done · ${pendingCount} pending`,
      badge: pendingCount > 0 ? `${pendingCount} Left` : 'All Set',
    };
  });

  return (
    <Card className="bg-card p-5 rounded-xl border border-border shadow-none flex flex-col gap-4">
      <CardHeader className="p-0 flex flex-row items-center justify-between space-y-0 gap-2">
        <CardTitle className="font-display font-semibold text-base text-foreground truncate">
          <h2>Fridge Magnet Standings</h2>
        </CardTitle>
        <Badge
          variant="outline"
          className="text-xs font-medium text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border-primary/25 tabular-nums shrink-0"
        >
          {totalCompleted} Done
        </Badge>
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-3">
        {roster.length === 0 ? (
          <div className="p-4 rounded-lg bg-surface-container/40 border border-dashed border-border text-center text-xs text-muted-foreground">
            No flatmate roster available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {roster.map((flatmate) => (
              <div
                key={flatmate.id}
                className="flex flex-col justify-between p-3 rounded-lg bg-surface-container/50 border border-border gap-2.5 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <Avatar className="w-7 h-7 shrink-0">
                    <AvatarFallback className={`text-xs font-semibold ${flatmate.avatarBg}`}>
                      {flatmate.initials}
                    </AvatarFallback>
                  </Avatar>
                  <Badge
                    variant="outline"
                    className="text-xs font-medium px-2 py-0.5 rounded-full bg-card border-border text-foreground tabular-nums shrink-0"
                  >
                    {flatmate.badge}
                  </Badge>
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {flatmate.firstName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate tabular-nums">
                    {flatmate.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Horizontal Sunday Auto-Rota Strip */}
        <div className="p-3.5 rounded-lg bg-surface-container/60 border border-border flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">Sunday Auto-Rota Switch</h3>
            <p className="text-xs text-muted-foreground">Shuffles Sundays at 10:00 AM.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onOpenDutyCharter}
            className="rm-press min-h-11 px-3.5 rounded-lg bg-card border-border text-xs font-medium text-foreground hover:bg-surface-container cursor-pointer shrink-0"
          >
            View Charter
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default FridgeMagnetStandings;
