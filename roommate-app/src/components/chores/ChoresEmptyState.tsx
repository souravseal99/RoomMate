import { Plus, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ChoresEmptyStateProps {
  onAddChore?: () => void;
  title?: string;
  description?: string;
}

export function ChoresEmptyState({
  onAddChore,
  title = 'All clean! No duties on your plate right now',
  description = 'There are no active duties matching your filter. Relax or add a new chore to the board.',
}: ChoresEmptyStateProps) {
  return (
    <Card className="flex flex-col items-center justify-center min-h-[280px] p-8 bg-card rounded-2xl border-dashed border-2 border-border/70 text-center shadow-none space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
        <Sparkles className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base sm:text-lg font-bold font-display text-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">{description}</p>
      </div>
      {onAddChore && (
        <Button
          type="button"
          onClick={onAddChore}
          className="bg-primary hover:bg-primary/90 text-primary-foreground min-h-[44px] rounded-full font-bold px-6 shadow-xs border-b-2 border-primary-fixed-dim motion-safe:active:scale-95 transition-all cursor-pointer mt-2 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          <span>Add Chore</span>
        </Button>
      )}
    </Card>
  );
}

export default ChoresEmptyState;
