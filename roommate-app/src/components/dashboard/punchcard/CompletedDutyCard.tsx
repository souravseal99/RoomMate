import { Check, CheckCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ChoreItem } from '@/types/choreTypes';
import { formatCompletedTime } from './punchcardUtils';

interface CompletedDutyCardProps {
  chore: ChoreItem;
  canManage: boolean;
  onUnstampRequest: (chore: ChoreItem) => void;
}

export function CompletedDutyCard({
  chore,
  canManage,
  onUnstampRequest,
}: Readonly<CompletedDutyCardProps>) {
  const body = (
    <>
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-7 h-7 rounded-lg bg-card border border-border flex items-center justify-center text-muted-foreground mt-0.5 shrink-0 group-hover:border-primary/40 transition-colors">
          <CheckCheck
            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-[10px] font-mono">
              {formatCompletedTime(chore.completedAt || chore.nextDue)} ·{' '}
              {chore.assignedToName || 'Flatmate'}
            </span>
            <Badge
              variant="outline"
              className="text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400 font-mono border-0 p-0"
            >
              Verified
            </Badge>
          </div>
          <h3 className="font-medium text-xs text-muted-foreground line-through mt-0.5 tracking-tight truncate">
            {chore.description}
          </h3>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <Badge
          variant="outline"
          className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border border-emerald-500/20 px-2 py-0.5 rounded shrink-0 font-mono inline-flex items-center gap-1"
        >
          <span>VERIFIED</span>
          <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
        </Badge>
        {canManage && (
          <span className="text-[9px] font-semibold tracking-wider uppercase text-muted-foreground group-hover:text-primary transition-colors font-mono">
            Click to unstamp
          </span>
        )}
      </div>
    </>
  );

  if (canManage) {
    return (
      <button
        type="button"
        onClick={() => onUnstampRequest(chore)}
        aria-label={`Unstamp completed duty: ${chore.description}`}
        className="w-full text-left p-3 sm:p-3.5 rounded-xl bg-muted/30 border border-border flex items-start justify-between gap-3 cursor-pointer hover:bg-muted/50 hover:border-primary/40 motion-safe:active:scale-[0.99] transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {body}
      </button>
    );
  }

  return (
    <div
      aria-label={`Completed duty, read-only: ${chore.description}`}
      className="w-full text-left p-3 sm:p-3.5 rounded-xl bg-muted/30 border border-border flex items-start justify-between gap-3"
    >
      {body}
    </div>
  );
}
