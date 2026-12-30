import { Clock, Bell, AlertTriangle } from 'lucide-react';
import type { ChoreItem } from '@/types/choreTypes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface OverdueUrgencyAlertProps {
  overdueChores: ChoreItem[];
  onSendNudge: (chore: ChoreItem) => void;
}

export function OverdueUrgencyAlert({ overdueChores, onSendNudge }: OverdueUrgencyAlertProps) {
  if (overdueChores.length === 0) return null;

  const topOverdue = overdueChores[0];
  const assignee = topOverdue.assignedToName || 'Flatmate';

  return (
    <Card
      role="region"
      aria-label="Overdue chores alert"
      className="w-full bg-destructive/10 border border-destructive/25 text-foreground p-4 rounded-xl shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
    >
      <div className="flex items-start sm:items-center gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-card text-destructive flex items-center justify-center shrink-0 border border-destructive/25">
          <Clock className="w-4 h-4" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="destructive"
              className="text-xs font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1 tabular-nums"
            >
              <AlertTriangle
                className="w-3 h-3 text-destructive-foreground shrink-0"
                aria-hidden="true"
              />
              {overdueChores.length > 1 ? `${overdueChores.length} overdue` : 'Overdue'}
            </Badge>
            <span className="font-semibold text-sm text-foreground">{topOverdue.description}</span>
            <span className="text-xs text-muted-foreground">{assignee}</span>
          </div>
          <p className="text-xs text-muted-foreground pt-0.5">
            {topOverdue.notes || `${assignee}'s chore is past due. Send a quick reminder.`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <Button
          type="button"
          variant="outline"
          onClick={() => onSendNudge(topOverdue)}
          className="rm-press inline-flex items-center gap-1.5 px-4 min-h-11 rounded-lg bg-card hover:bg-surface-container text-foreground font-medium text-xs border border-border transition-colors shadow-none cursor-pointer"
        >
          <Bell className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <span>Send reminder</span>
        </Button>
      </div>
    </Card>
  );
}

export default OverdueUrgencyAlert;
