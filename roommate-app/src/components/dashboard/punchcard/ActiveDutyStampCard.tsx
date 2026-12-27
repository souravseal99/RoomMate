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
        'p-3 sm:p-3.5 rounded-xl border transition-colors',
        isStamped
          ? cn(
              'bg-muted/30 border-border',
              canManage && 'hover:bg-muted/50 hover:border-primary/40'
            )
          : 'bg-primary/5 border border-primary/40 shadow-xs'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Button
            type="button"
            disabled={!canManage || isPending}
            onClick={handleAction}
            aria-label={
              !canManage
                ? `Only ${chore.assignedToName || 'the assignee'} or an admin can update this duty`
                : isStamped
                  ? 'Unstamp chore verification'
                  : 'Stamp chore completed'
            }
            className={cn(
              'w-10 h-10 sm:w-11 sm:h-11 min-h-[40px] min-w-[40px] p-0 rounded-xl flex items-center justify-center transition-colors mt-0.5 group shrink-0 border border-primary/30',
              canManage
                ? 'motion-safe:active:scale-95 cursor-pointer'
                : 'opacity-60 cursor-not-allowed',
              isStamped
                ? 'bg-emerald-600 text-white shadow-none hover:bg-emerald-700'
                : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm'
            )}
          >
            {isPending ? (
              <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Check
                className="w-5 h-5 motion-safe:group-hover:scale-110 transition-transform stroke-[2.8]"
                aria-hidden="true"
              />
            )}
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge
                variant="default"
                className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-primary text-primary-foreground shadow-xs font-mono border-0"
              >
                {assigneeLabel}
              </Badge>
              {!isStamped && (
                <Badge
                  variant={chore.priority === 'HIGH' ? 'destructive' : 'secondary'}
                  className={cn(
                    'text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded font-mono border-0',
                    chore.priority === 'HIGH'
                      ? 'bg-destructive text-white motion-safe:animate-pulse'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  {chore.priority === 'HIGH' ? 'URGENT' : 'ROTATION'}
                </Badge>
              )}
            </div>
            <h3
              className={cn(
                'font-bold text-xs sm:text-sm text-foreground mt-1 leading-tight tracking-tight',
                isStamped && 'line-through text-muted-foreground'
              )}
            >
              {chore.description}
            </h3>
            <p className="text-muted-foreground text-[11px] mt-0.5 font-medium flex items-center gap-1 font-mono">
              {formatChoreDue(chore.nextDue)}
              {chore.notes ? ` · ${chore.notes}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!canManage || isPending}
          onClick={handleAction}
          className={cn(
            'flex flex-col items-end gap-1 shrink-0 rounded-md p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            canManage ? 'cursor-pointer group' : 'cursor-default'
          )}
        >
          <Badge
            variant={isStamped ? 'secondary' : 'default'}
            className={cn(
              'font-mono px-2 py-0.5 rounded-md shadow-xs font-bold text-[11px] border-0 inline-flex items-center gap-1',
              isStamped ? 'bg-emerald-600 text-white' : 'bg-primary text-primary-foreground'
            )}
          >
            {isStamped ? (
              <>
                <span>STAMPED</span>
                <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
              </>
            ) : (
              'PENDING'
            )}
          </Badge>
          <span className="text-[9px] font-semibold tracking-wider uppercase text-primary font-mono group-hover:underline">
            {!canManage ? '' : isStamped ? 'Click to unstamp' : 'Click to stamp'}
          </span>
        </button>
      </div>
    </div>
  );
}
