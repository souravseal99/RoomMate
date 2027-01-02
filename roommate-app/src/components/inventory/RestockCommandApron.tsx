import {
  AlertTriangle,
  CheckCircle2,
  UserCheck,
  RefreshCw,
  Zap,
  Milk,
  Egg,
  Utensils,
  Coffee,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { InventoryItem } from '@/types/inventoryTypes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface RestockCommandApronProps {
  lowStockItems: InventoryItem[];
  isSyncing?: boolean;
  shopperName?: string;
  onSyncAllToCart: () => void;
  onQuickAddStaple: (name: string, quantity: number, unit?: string) => void;
}

const QUICK_PICK_STAPLES = [
  { name: 'Barista Oat Milk', unit: 'carton', icon: Milk },
  { name: 'Pasture Eggs', unit: 'carton', icon: Egg },
  { name: 'Sourdough Bread', unit: 'loaf', icon: Utensils },
  { name: 'Coffee Beans', unit: 'bag', icon: Coffee },
  { name: 'Paper Towels', unit: 'pack', icon: Layers },
  { name: 'Dish Soap', unit: 'bottle', icon: Sparkles },
];

export function RestockCommandApron({
  lowStockItems,
  isSyncing = false,
  shopperName = 'You',
  onSyncAllToCart,
  onQuickAddStaple,
}: RestockCommandApronProps) {
  const lowCount = lowStockItems.length;

  const lowItemNames =
    lowStockItems.length > 0
      ? lowStockItems
          .slice(0, 3)
          .map((item) => `${item.name} (${item.quantity} left)`)
          .join(', ') + (lowStockItems.length > 3 ? ` +${lowStockItems.length - 3} more` : '')
      : 'All common kitchen & domestic supplies well stocked';

  return (
    <section className="w-full" aria-label="Restock summary and quick staples">
      <Card className="rounded-xl border border-border bg-card p-4 sm:p-5 gap-0 shadow-none">
        {/* Top Split: Alert & Primary Sync Command */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border/60">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                lowCount > 0
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-surface-container text-muted-foreground'
              }`}
              aria-hidden="true"
            >
              {lowCount > 0 ? (
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
              ) : (
                <CheckCircle2 className="w-5 h-5 stroke-[2.2] text-primary" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-semibold text-base text-foreground tabular-nums">
                  {lowCount > 0
                    ? `${lowCount} item${lowCount > 1 ? 's' : ''} running low or empty`
                    : 'Pantry inventory is healthy'}
                </h2>
                {lowCount > 0 ? (
                  <Badge variant="destructive" className="text-xs font-medium px-2">
                    Restock needed
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="text-xs font-medium px-2 text-primary bg-primary/10 border-primary/20"
                  >
                    Optimal levels
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">{lowItemNames}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
            <div className="inline-flex items-center gap-2 px-3 py-2 min-h-11 rounded-lg bg-surface-container border border-border text-foreground text-xs font-medium">
              <UserCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span className="truncate">
                Shopping as <strong className="text-foreground font-semibold">{shopperName}</strong>
              </span>
            </div>

            <Button
              type="button"
              onClick={onSyncAllToCart}
              disabled={isSyncing || lowCount === 0}
              className="rm-press min-h-11 px-4 rounded-lg text-sm font-semibold gap-2 justify-center cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isSyncing ? 'motion-safe:animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'Syncing…' : 'Sync to Cart'}</span>
            </Button>
          </div>
        </div>

        {/* Quick-Pick Staples Strip */}
        <div className="pt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-muted-foreground text-xs shrink-0 mr-1 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Quick-pick staples:
          </span>

          {QUICK_PICK_STAPLES.map((staple) => {
            const Icon = staple.icon;
            return (
              <Button
                key={staple.name}
                type="button"
                variant="outline"
                onClick={() => onQuickAddStaple(staple.name, 1, staple.unit)}
                className="rm-press shrink-0 min-h-11 px-3 rounded-lg bg-card hover:bg-surface-container border border-border text-foreground font-medium text-xs gap-1.5 shadow-none flex items-center cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>{staple.name}</span>
                <span className="text-muted-foreground font-normal">1 {staple.unit}</span>
              </Button>
            );
          })}
        </div>
      </Card>
    </section>
  );
}
