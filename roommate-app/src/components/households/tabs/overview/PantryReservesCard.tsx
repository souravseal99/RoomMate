import { Droplets, Loader2, Package, ShoppingCart } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { computeStockMetrics } from '@/utils/inventoryStock';

export interface OverviewInventoryItem {
  inventoryItemId: string;
  name: string;
  quantity: number;
  lowThreshold?: number | null;
  threshold?: number | null;
  unit?: string | null;
  category?: string | null;
}

interface PantryReservesCardProps {
  lowStockItems: OverviewInventoryItem[];
  isPushingToCart: boolean;
  onPushCart: () => void;
}

export function PantryReservesCard({
  lowStockItems,
  isPushingToCart,
  onPushCart,
}: Readonly<PantryReservesCardProps>) {
  return (
    <Card className="@container bg-card rounded-2xl p-5 sm:p-6 shadow-xs border-border flex flex-col gap-4">
      <CardHeader className="p-0 flex flex-row items-center justify-between gap-3 space-y-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
              lowStockItems.length > 0
                ? 'bg-destructive/12 border-destructive/25 text-destructive'
                : 'bg-primary/10 border-primary/20 text-primary'
            }`}
          >
            <Package className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <CardTitle className="font-bold text-sm text-foreground font-display leading-tight">
              <h2>Pantry &amp; Supplies</h2>
            </CardTitle>
            <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
              {lowStockItems.length > 0
                ? `${lowStockItems.length} item${
                    lowStockItems.length === 1 ? '' : 's'
                  } need replenishment`
                : 'All inventory items within normal threshold'}
            </p>
          </div>
        </div>
        {lowStockItems.length > 0 ? (
          <Badge
            variant="outline"
            className="px-2.5 py-1 rounded-full bg-destructive/10 text-destructive border-destructive/25 font-mono text-[10px] font-bold uppercase shrink-0"
          >
            Low Reserves
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 font-mono text-[10px] font-bold uppercase shrink-0"
          >
            Stocked
          </Badge>
        )}
      </CardHeader>

      <CardContent className="p-0 flex flex-col gap-3">
        {lowStockItems.length > 0 ? (
          <>
            {lowStockItems.slice(0, 3).map((item) => {
              const threshold = Math.max(item.lowThreshold ?? item.threshold ?? 1, 0);
              const { status, percent } = computeStockMetrics(item.quantity, threshold);
              const qtyUnit = item.unit || (item.quantity === 1 ? 'unit' : 'units');
              const thresholdUnit = item.unit || (threshold === 1 ? 'unit' : 'units');
              const barWidth = status === 'out' ? 0 : Math.max(5, percent);
              return (
                <div
                  key={item.inventoryItemId}
                  className="bg-surface-container rounded-xl p-3 flex flex-col gap-2"
                >
                  <div className="flex justify-between items-center text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Droplets className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-foreground truncate">{item.name}</span>
                    </div>
                    <span className="font-mono font-bold text-destructive tabular-nums shrink-0">
                      {item.quantity} {qtyUnit} Left
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${item.name} stock level`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden"
                  >
                    <div
                      className="bg-destructive h-full rounded-full motion-safe:transition-all"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-muted-foreground text-[10px] font-mono tabular-nums">
                    <span>
                      Threshold: {threshold} {thresholdUnit} min reserve
                    </span>
                    <span>Category: {item.category || 'General'}</span>
                  </div>
                </div>
              );
            })}

            <Button
              type="button"
              onClick={onPushCart}
              disabled={isPushingToCart}
              className="w-full min-h-[44px] bg-primary text-primary-foreground hover:bg-primary/90 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm motion-safe:active:scale-95 transition-all cursor-pointer border-b-2 border-primary-fixed-dim disabled:opacity-50 mt-1"
            >
              {isPushingToCart ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                Push {lowStockItems.length} Low Item{lowStockItems.length === 1 ? '' : 's'} to
                Shared Cart
              </span>
            </Button>
          </>
        ) : (
          <div className="bg-surface-container rounded-xl p-4 text-center flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
            <Package className="w-6 h-6 text-primary mb-1" aria-hidden="true" />
            <span className="font-bold text-foreground">Pantry Fully Stocked</span>
            <span className="text-[11px]">
              No supplies are currently below their minimum reserves.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
