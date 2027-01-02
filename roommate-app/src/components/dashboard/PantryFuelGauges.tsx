import { ShoppingBag, Loader2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useHousehold from '@/hooks/useHousehold';
import { useInventoryQuery } from '@/hooks/queries/useInventoryQueries';
import { useAddLowStockToCartMutation } from '@/hooks/queries/useShoppingCartQueries';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/utils';
import { computeStockMetrics } from '@/utils/inventoryStock';

export function PantryFuelGauges() {
  const navigate = useNavigate();
  const { activeHouseholdId } = useHousehold();
  const {
    data: inventory = [],
    isLoading,
    isError,
    refetch,
  } = useInventoryQuery(activeHouseholdId);
  const addLowStockMutation = useAddLowStockToCartMutation();

  const lowStockItems = inventory.filter(
    (item) =>
      computeStockMetrics(item.quantity, item.lowThreshold ?? item.threshold ?? 2).status !== 'ok'
  );

  // Show lowest-ratio items first so restock needs stay at the top
  const prioritizedItems = [...inventory]
    .sort((a, b) => {
      const aMin = Math.max(a.lowThreshold ?? a.threshold ?? 2, 1);
      const bMin = Math.max(b.lowThreshold ?? b.threshold ?? 2, 1);
      return a.quantity / aMin - b.quantity / bMin;
    })
    .slice(0, 4);

  const lowCount = lowStockItems.length;

  const handleRestock = () => {
    if (!activeHouseholdId || lowCount === 0) return;
    addLowStockMutation.mutate(activeHouseholdId, {
      onSuccess: () => {
        toast.success(`${lowCount} pantry items added to shopping cart!`);
      },
      onError: () => {
        toast.error('Could not add low-stock items to cart. Please try again.');
      },
    });
  };

  return (
    <Card
      aria-label="Pantry stock and restock"
      className="bg-card rounded-xl p-5 border border-border shadow-none space-y-4 min-w-0"
    >
      <CardHeader className="p-0 flex flex-row items-center justify-between border-b border-border pb-3 space-y-0 gap-2">
        <CardTitle>
          <h2 className="text-base font-semibold tracking-tight text-foreground">Pantry</h2>
        </CardTitle>
        <span className="text-xs text-muted-foreground tabular-nums shrink-0">
          {isLoading
            ? 'Loading...'
            : isError
              ? 'Error'
              : lowCount > 0
                ? `${lowCount} to restock`
                : 'All stocked'}
        </span>
      </CardHeader>

      <CardContent className="p-0 space-y-4">
        {isLoading ? (
          <div className="py-4 text-sm text-muted-foreground">Loading pantry items...</div>
        ) : isError ? (
          <div role="alert" className="py-4 space-y-2 text-sm">
            <p className="text-destructive font-medium">Could not load pantry items.</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              className="min-h-11 px-4 rounded-lg text-xs font-semibold cursor-pointer"
            >
              Retry
            </Button>
          </div>
        ) : prioritizedItems.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            No pantry items tracked yet. Open Pantry to add essentials.
          </p>
        ) : (
          <ul className="divide-y divide-border" aria-label="Pantry stock levels">
            {prioritizedItems.map((item) => {
              const threshold = Math.max(item.lowThreshold ?? item.threshold ?? 2, 0);
              const { status } = computeStockMetrics(item.quantity, threshold);
              const isOut = status === 'out';
              const isLow = status === 'low';

              return (
                <li
                  key={item.inventoryItemId}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <span className="font-medium text-foreground truncate">{item.name}</span>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {item.quantity}
                      {item.unit ? ` ${item.unit}` : ''}
                    </span>
                    <span
                      className={cn(
                        'text-xs font-medium min-w-[32px] text-right',
                        isOut
                          ? 'text-destructive'
                          : isLow
                            ? 'text-primary'
                            : 'text-muted-foreground'
                      )}
                    >
                      {isOut ? 'Out' : isLow ? 'Low' : 'OK'}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
          {lowCount > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={handleRestock}
              disabled={addLowStockMutation.isPending}
              className="rm-press flex-1 min-h-11 px-4 rounded-lg bg-surface-container border border-border hover:bg-surface-container-high text-foreground font-medium text-xs shadow-none cursor-pointer disabled:opacity-50 gap-2"
            >
              {addLowStockMutation.isPending ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <ShoppingBag className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
              )}
              <span>Add {lowCount} to cart</span>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate('/inventory')}
            className={cn(
              'rm-press min-h-11 px-3 rounded-lg text-xs font-semibold text-primary hover:bg-surface-container cursor-pointer gap-1',
              lowCount === 0 ? 'w-full justify-between' : 'shrink-0'
            )}
          >
            <span>Open Pantry</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default PantryFuelGauges;
