import { Plus, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PantrySubHeaderProps {
  householdName?: string;
  memberCount?: number;
  totalItemCount?: number;
  lowStockCount?: number;
  cartItemCount?: number;
  onAddCustomItem: () => void;
  onScrollToCart?: () => void;
  disabled?: boolean;
}

export function PantrySubHeader({
  householdName = 'My Household',
  memberCount,
  totalItemCount,
  lowStockCount,
  cartItemCount,
  onAddCustomItem,
  onScrollToCart,
  disabled = false,
}: PantrySubHeaderProps) {
  const hasMembers = typeof memberCount === 'number' && memberCount > 0;

  return (
    <section
      aria-label="Pantry header"
      className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-border"
    >
      <div className="flex flex-col gap-1 min-w-0">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl text-foreground tracking-tight">
          Pantry
        </h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {householdName}
          {hasMembers ? ` · ${memberCount} ${memberCount === 1 ? 'member' : 'members'}` : ''}
          {typeof totalItemCount === 'number' ? ` · ${totalItemCount} tracked` : ''}
          {typeof lowStockCount === 'number' && lowStockCount > 0 && (
            <span className="text-destructive font-medium"> · {lowStockCount} low</span>
          )}
        </p>
      </div>

      {!disabled && (
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onAddCustomItem}
            className="rm-press flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 min-h-11 rounded-lg bg-card hover:bg-surface-container border border-border text-foreground font-medium text-sm shadow-none transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <span>Add item</span>
          </Button>

          {typeof cartItemCount === 'number' && (
            <Button
              type="button"
              onClick={onScrollToCart}
              className="rm-press flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 min-h-11 rounded-lg bg-primary hover:opacity-90 text-primary-foreground font-semibold text-sm shadow-none transition-opacity cursor-pointer tabular-nums"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>Cart ({cartItemCount})</span>
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

export default PantrySubHeader;
