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
    <div className="p-3 sm:p-3.5 rounded-xl bg-card border border-border flex items-start justify-between gap-3 shadow-xs">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-muted/40 border border-border flex items-center justify-center text-muted-foreground mt-0.5 shrink-0">
          <Clock className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-xs text-foreground tracking-tight">
              {isAssignedToMe
                ? `${chore.assignedToName || 'You'} (You)`
                : chore.assignedToName || 'Flatmate'}
            </span>
            <span className="text-[11px] text-muted-foreground font-medium font-mono">
              {formatChoreDue(chore.nextDue)}
            </span>
          </div>
          <h3 className="font-semibold text-xs text-foreground mt-0.5 tracking-tight truncate">
            {chore.description}
          </h3>
          <p className="text-muted-foreground text-[10px]">
            {chore.notes ||
              (chore.priority === 'HIGH' ? 'High priority chore' : 'Common area duty')}
          </p>
        </div>
      </div>
      {canManage ? (
        <Button
          type="button"
          size="sm"
          onClick={() => onStamp(chore)}
          disabled={isStamped || chore.completed || isPending}
          className="h-7 px-2.5 rounded-md text-[11px] font-semibold shrink-0 cursor-pointer shadow-xs"
        >
          Stamp
        </Button>
      ) : null}
    </div>
  );
}
