import { Plus, ShoppingCart, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface PantrySubHeaderProps {
  householdName?: string;
  memberCount?: number;
  totalItemCount?: number;
  lowStockCount?: number;
  cartItemCount: number;
  onAddCustomItem: () => void;
  onScrollToCart?: () => void;
}

export function PantrySubHeader({
  householdName = 'My Household',
  memberCount,
  totalItemCount,
  lowStockCount,
  cartItemCount,
  onAddCustomItem,
  onScrollToCart,
}: PantrySubHeaderProps) {
  const hasMembers = typeof memberCount === 'number' && memberCount > 0;

  return (
    <section
      aria-label="Pantry header"
      className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-2 pb-1"
    >
      {/* Left Column: Badges & Headings */}
      <div className="flex flex-col gap-2 min-w-0">
        {/* Micro Domestic Vitals Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[26px] rounded-full bg-surface-container text-muted-foreground font-semibold text-[11px] uppercase tracking-wider border-border/50 tabular-nums"
          >
            {householdName}
            {hasMembers ? ` · ${memberCount} ${memberCount === 1 ? 'Flatmate' : 'Flatmates'}` : ''}
          </Badge>

          {typeof totalItemCount === 'number' && (
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[26px] rounded-full bg-surface-container-low text-muted-foreground font-medium text-[11px] border-border/40 tabular-nums"
            >
              <Package className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>{totalItemCount} tracked</span>
              {typeof lowStockCount === 'number' && lowStockCount > 0 && (
                <span className="text-destructive font-semibold">· {lowStockCount} low</span>
              )}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary shrink-0"
            aria-hidden="true"
          >
            <Package className="w-4 h-4 stroke-[2.2]" />
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
            Pantry &amp; Shared Shopping Cart
          </h1>
        </div>

        <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
          Shared pantry stock, quantity tracking, and automated grocery restock checklist for{' '}
          <span className="font-medium text-foreground">{householdName}</span>.
        </p>
      </div>

      {/* Right Column: Tactile Action Controls */}
      <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onAddCustomItem}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] rounded-full bg-surface-container hover:bg-surface-container-high border-border/60 text-foreground font-semibold text-xs sm:text-sm shadow-xs motion-safe:transition-all cursor-pointer motion-safe:active:scale-95"
        >
          <Plus className="w-4 h-4 text-primary stroke-[2.5]" aria-hidden="true" />
          <span>Add Custom Item</span>
        </Button>

        <Button
          type="button"
          onClick={onScrollToCart}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm shadow-xs border-b-2 border-primary-fixed-dim motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 tabular-nums"
        >
          <ShoppingCart className="w-4 h-4" aria-hidden="true" />
          <span>
            Cart ({cartItemCount} {cartItemCount === 1 ? 'item' : 'items'})
          </span>
        </Button>
      </div>
    </section>
  );
}

export default PantrySubHeader;
