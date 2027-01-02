import { Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ChoreItem } from '@/types/choreTypes';
import { formatChoreDue } from './punchcardUtils';

interface NextDutyCardProps {
  chore: ChoreItem;
  isAssignedToMe: boolean;
  canManage: boolean;
  isStamped: boolean;
  isPending: boolean;
  onStamp: (chore: ChoreItem) => void;
}

export function NextDutyCard({
  chore,
  isAssignedToMe,
  canManage,
  isStamped,
  isPending,
  onStamp,
}: Readonly<NextDutyCardProps>) {
  return (
    <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between gap-2.5 min-w-0">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-surface-container border border-border flex items-center justify-center text-muted-foreground mt-0.5 shrink-0">
          <Clock className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-xs text-foreground truncate">
              {isAssignedToMe
                ? `${chore.assignedToName || 'You'} (You)`
                : chore.assignedToName || 'Flatmate'}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatChoreDue(chore.nextDue)}
            </span>
          </div>
          <h3 className="font-semibold text-xs text-foreground mt-0.5 truncate">
            {chore.description}
          </h3>
          <p className="text-muted-foreground text-xs truncate">
            {chore.notes || (chore.priority === 'HIGH' ? 'High priority chore' : 'Shared chore')}
          </p>
        </div>
      </div>
      {canManage ? (
        <Button
          type="button"
          size="sm"
          onClick={() => onStamp(chore)}
          disabled={isStamped || chore.completed || isPending}
          className="rm-press min-h-11 px-3 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
        >
          Done
        </Button>
      ) : null}
    </div>
  );
}
