import { Refrigerator, AlertTriangle, ShoppingBag, Loader2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useHousehold from '@/hooks/useHousehold';
import { useInventoryQuery } from '@/hooks/queries/useInventoryQueries';
import { useAddLowStockToCartMutation } from '@/hooks/queries/useShoppingCartQueries';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/utils';

export function PantryFuelGauges() {
  const navigate = useNavigate();
  const { activeHouseholdId } = useHousehold();
  const { data: inventory = [] } = useInventoryQuery(activeHouseholdId);
  const addLowStockMutation = useAddLowStockToCartMutation();

  const lowStockItems = inventory.filter(
    (item) => item.quantity <= (item.lowThreshold ?? item.threshold ?? 2)
  );

  // Prioritize low-stock items, then show lowest-ratio stocked items so fuel gauges remain informative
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
        toast.success(`${lowCount} pantry items added to shopping cart!`, {
          icon: <ShoppingBag className="w-4 h-4 text-primary" />,
        });
      },
    });
  };

  return (
    <Card
      aria-label="Shared Pantry Inventory & Restock"
      className="bg-card rounded-2xl p-5 sm:p-6 border border-border shadow-xs space-y-4 select-none"
    >
      {/* Header */}
      <CardHeader className="p-0 flex flex-row items-center justify-between border-b border-border/60 pb-3 space-y-0 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs shrink-0">
            <Refrigerator className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </div>
          <CardTitle>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground font-display truncate">
              Shared Pantry Gauges
            </h2>
          </CardTitle>
        </div>
        <Badge
          variant="outline"
          className={cn(
            'text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-md font-mono shrink-0',
            lowCount > 0
              ? 'text-primary bg-primary/10 border-primary/25'
              : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25'
          )}
        >
          {lowCount > 0 ? `${lowCount} Need Restock` : 'Stocked'}
        </Badge>
      </CardHeader>

      <CardContent className="p-0 space-y-4">
        {prioritizedItems.length === 0 ? (
          <div className="py-6 px-4 text-center text-xs text-muted-foreground font-mono bg-muted/20 rounded-xl border border-dashed border-border/60">
            No pantry items tracked yet. Add essentials in Pantry &amp; Stock.
          </div>
        ) : (
          <ul className="space-y-3" aria-label="Pantry stock fuel gauges">
            {prioritizedItems.map((item) => {
              const threshold = Math.max(item.lowThreshold ?? item.threshold ?? 2, 1);
              const capacity = Math.max(threshold * 2, item.quantity, 1);
              const percent = Math.min(
                100,
                Math.max(0, Math.round((item.quantity / capacity) * 100))
              );
              const isOut = item.quantity <= 0;
              const isLow = item.quantity <= threshold;

              return (
                <li key={item.inventoryItemId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {isLow && (
                        <AlertTriangle
                          className={cn(
                            'w-3.5 h-3.5 shrink-0',
                            isOut ? 'text-destructive' : 'text-terracotta'
                          )}
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-semibold text-foreground tracking-tight truncate">
                        {item.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-bold text-foreground text-xs tabular-nums">
                        {item.quantity}
                        {item.unit ? ` ${item.unit}` : ''}
                        <span className="text-muted-foreground font-normal">
                          {' '}
                          / min {threshold}
                        </span>
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded font-mono',
                          isOut
                            ? 'text-destructive bg-destructive/10 border-destructive/25'
                            : isLow
                              ? 'text-primary bg-primary/10 border-primary/25'
                              : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25'
                        )}
                      >
                        {isOut ? 'Out' : isLow ? 'Low' : 'OK'}
                      </Badge>
                    </div>
                  </div>

                  {/* Visual Fuel Gauge Track */}
                  <div
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${item.name} stock level`}
                    className="w-full h-2 rounded-full bg-surface-container overflow-hidden border border-border/40"
                  >
                    <div
                      className={cn(
                        'h-full rounded-full transition-[width] duration-500',
                        isOut ? 'bg-destructive' : isLow ? 'bg-primary' : 'bg-emerald-500'
                      )}
                      style={{ width: `${Math.max(percent, isOut ? 0 : 8)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleRestock}
            disabled={addLowStockMutation.isPending || lowCount === 0}
            className="flex-1 min-h-[42px] py-2 px-4 rounded-xl bg-surface-container border border-border hover:bg-surface-container-high text-foreground font-semibold text-xs motion-safe:active:scale-95 transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
          >
            {addLowStockMutation.isPending ? (
              <Loader2
                className="w-4 h-4 motion-safe:animate-spin text-primary"
                aria-hidden="true"
              />
            ) : (
              <ShoppingBag className="w-4 h-4 text-primary" aria-hidden="true" />
            )}
            <span>{lowCount > 0 ? `Auto-Add to Cart (${lowCount})` : 'Pantry Stocked'}</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate('/inventory')}
            className="min-h-[42px] px-3 rounded-xl text-xs font-bold text-primary hover:bg-primary/5 cursor-pointer gap-1 shrink-0"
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
