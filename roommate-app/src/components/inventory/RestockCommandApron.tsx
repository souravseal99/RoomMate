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
  {
    name: 'Barista Oat Milk',
    unit: 'carton',
    icon: Milk,
    color: 'text-amber-600 dark:text-amber-400',
  },
  { name: 'Pasture Eggs', unit: 'carton', icon: Egg, color: 'text-amber-600 dark:text-amber-400' },
  {
    name: 'Sourdough Bread',
    unit: 'loaf',
    icon: Utensils,
    color: 'text-orange-600 dark:text-orange-400',
  },
  { name: 'Coffee Beans', unit: 'bag', icon: Coffee, color: 'text-amber-700 dark:text-amber-400' },
  { name: 'Paper Towels', unit: 'pack', icon: Layers, color: 'text-sky-600 dark:text-sky-400' },
  {
    name: 'Dish Soap',
    unit: 'bottle',
    icon: Sparkles,
    color: 'text-emerald-600 dark:text-emerald-400',
  },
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
      <Card className="rounded-2xl border-primary/20 bg-gradient-to-r from-primary/10 via-card to-card p-4 sm:p-5 shadow-xs motion-safe:transition-all">
        {/* Top Split: Alert & Primary Sync Command */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border/50">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                lowCount > 0
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
              aria-hidden="true"
            >
              {lowCount > 0 ? (
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
              ) : (
                <CheckCircle2 className="w-5 h-5 stroke-[2.2] text-primary" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-sm sm:text-base text-foreground tabular-nums">
                  {lowCount > 0
                    ? `${lowCount} item${lowCount > 1 ? 's' : ''} running low or empty`
                    : 'Pantry inventory is healthy'}
                </h2>
                {lowCount > 0 ? (
                  <Badge
                    variant="destructive"
                    className="text-[11px] font-extrabold uppercase tracking-wider h-5 px-2"
                  >
                    Restock needed
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="text-[11px] font-extrabold uppercase tracking-wider h-5 px-2 text-primary bg-primary/10 border-primary/20"
                  >
                    Optimal levels
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">{lowItemNames}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl bg-card border border-border/60 text-foreground text-xs font-medium shadow-2xs">
              <UserCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>
                Run Lead: <strong className="text-foreground font-semibold">{shopperName}</strong>
              </span>
            </div>

            <Button
              type="button"
              onClick={onSyncAllToCart}
              disabled={isSyncing || lowCount === 0}
              className="min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold gap-2 justify-center cursor-pointer motion-safe:active:scale-95"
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
        <div className="pt-3.5 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs">
          <span className="font-semibold text-muted-foreground uppercase text-[11px] shrink-0 mr-1 flex items-center gap-1 tracking-wider">
            <Zap className="w-3.5 h-3.5 text-primary fill-primary" aria-hidden="true" /> Quick-Pick
            Staples:
          </span>

          {QUICK_PICK_STAPLES.map((staple) => {
            const Icon = staple.icon;
            return (
              <Button
                key={staple.name}
                type="button"
                variant="outline"
                onClick={() => onQuickAddStaple(staple.name, 1, staple.unit)}
                className="shrink-0 min-h-[44px] px-3 rounded-xl bg-card hover:bg-muted/50 border-border/60 text-foreground font-medium text-xs gap-1.5 shadow-2xs flex items-center cursor-pointer motion-safe:active:scale-95"
              >
                <Icon className={`w-3.5 h-3.5 ${staple.color} shrink-0`} aria-hidden="true" />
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
