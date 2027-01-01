import { Check, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ChoreItem } from '@/types/choreTypes';
import { cn } from '@/utils/utils';
import { formatChoreDue } from './punchcardUtils';

interface ActiveDutyStampCardProps {
  chore: ChoreItem;
  assigneeLabel: string;
  isStamped: boolean;
  canManage: boolean;
  isPending: boolean;
  onStampOrUnstamp: (chore: ChoreItem) => void;
}

export function ActiveDutyStampCard({
  chore,
  assigneeLabel,
  isStamped,
  canManage,
  isPending,
  onStampOrUnstamp,
}: Readonly<ActiveDutyStampCardProps>) {
  const handleAction = () => {
    if (!canManage) return;
    onStampOrUnstamp(chore);
  };

  return (
    <div
      id="duty-card-urgent"
      className={cn(
        'p-3.5 rounded-xl border transition-colors flex flex-col gap-3 min-w-0',
        isStamped
          ? cn(
              'bg-muted/30 border-border',
              canManage && 'hover:bg-muted/50 hover:border-primary/40'
            )
          : 'bg-surface-container/60 border-border'
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge
                variant="default"
                className="text-xs font-medium px-2 py-0.5 rounded bg-primary text-primary-foreground border-0"
              >
                {assigneeLabel}
              </Badge>
              {!isStamped && chore.priority === 'HIGH' && (
                <Badge
                  variant="outline"
                  className="text-xs font-medium px-2 py-0.5 rounded border-destructive/30 bg-destructive/10 text-destructive"
                >
                  Urgent
                </Badge>
              )}
            </div>
            <span className="text-xs font-medium text-muted-foreground shrink-0">
              {isStamped ? 'Done' : 'Pending'}
            </span>
          </div>

          <h3
            className={cn(
              'font-semibold text-sm text-foreground leading-snug',
              isStamped && 'line-through text-muted-foreground'
            )}
          >
            {chore.description}
          </h3>
          <p className="text-muted-foreground text-xs truncate">
            {formatChoreDue(chore.nextDue)}
            {chore.notes ? ` · ${chore.notes}` : ''}
          </p>
        </div>
      </div>

      {canManage && (
        <Button
          type="button"
          disabled={isPending}
          onClick={handleAction}
          className={cn(
            'rm-press w-full min-h-11 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer',
            isStamped
              ? 'bg-surface-container text-foreground border border-border hover:bg-surface-container-high'
              : 'bg-primary text-primary-foreground hover:opacity-90'
          )}
        >
          {isPending ? (
            <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          )}
          <span>{isStamped ? 'Undo' : 'Mark done'}</span>
        </Button>
      )}
    </div>
  );
}
