import { useState, useMemo } from 'react';
import {
  Search,
  History,
  Minus,
  Plus,
  ShoppingCart,
  Package,
  PackageOpen,
  Edit2,
  Lightbulb,
} from 'lucide-react';
import type { InventoryItem } from '@/types/inventoryTypes';
import { computeStockMetrics } from '@/utils/inventoryStock';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CommunalPantryShelfProps {
  items: InventoryItem[];
  isLoading?: boolean;
  onUpdateQuantity: (item: InventoryItem, delta: number) => void;
  onAddToCart: (item: InventoryItem) => void;
  onEditItem: (item: InventoryItem) => void;
  onAddNewItem: () => void;
}

type FilterTab = 'all' | 'low' | 'out';
type SortOption = 'urgency' | 'name' | 'recent';

function formatRelativeTime(dateString?: string): string {
  if (!dateString) return 'recently';
  try {
    const diffMs = Date.now() - new Date(dateString).getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return 'just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    const diffWeeks = Math.floor(diffDays / 7);
    return `${diffWeeks}w ago`;
  } catch {
    return 'recently';
  }
}

export function CommunalPantryShelf({
  items,
  isLoading = false,
  onUpdateQuantity,
  onAddToCart,
  onEditItem,
  onAddNewItem,
}: CommunalPantryShelfProps) {
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('urgency');

  const lowStockCount = useMemo(() => {
    return items.filter(
      (item) => computeStockMetrics(item.quantity, item.lowThreshold).status === 'low'
    ).length;
  }, [items]);

  const outOfStockCount = useMemo(() => {
    return items.filter(
      (item) => computeStockMetrics(item.quantity, item.lowThreshold).status === 'out'
    ).length;
  }, [items]);

  const filteredAndSortedItems = useMemo(() => {
    const result = items.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase().trim());
      if (!matchesSearch) return false;

      const { status } = computeStockMetrics(item.quantity, item.lowThreshold);
      if (filterTab === 'low') {
        return status === 'low';
      }
      if (filterTab === 'out') {
        return status === 'out';
      }
      return true;
    });

    return result.sort((a, b) => {
      if (sortOption === 'urgency') {
        // Out of stock first, then low stock, then healthy
        const urgencyRank = { out: 0, low: 1, ok: 2 };
        const aUrgency = urgencyRank[computeStockMetrics(a.quantity, a.lowThreshold).status];
        const bUrgency = urgencyRank[computeStockMetrics(b.quantity, b.lowThreshold).status];
        if (aUrgency !== bUrgency) return aUrgency - bUrgency;
        return a.name.localeCompare(b.name);
      }
      if (sortOption === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortOption === 'recent') {
        const dateA = new Date(a.updatedAt || a.lastUpdated || 0).getTime();
        const dateB = new Date(b.updatedAt || b.lastUpdated || 0).getTime();
        return dateB - dateA;
      }
      return 0;
    });
  }, [items, searchQuery, filterTab, sortOption]);

  return (
    <Card className="bg-card rounded-xl border border-border shadow-none overflow-hidden p-0 gap-0">
      <h2 className="sr-only">Communal Pantry Shelf</h2>
      {/* View Controls Bar */}
      <div className="p-4 sm:px-5 border-b border-border flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Segmented Filter Tabs */}
        <div
          role="group"
          aria-label="Filter pantry items by stock level"
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container border border-border text-xs shrink-0"
        >
          <Button
            type="button"
            variant="ghost"
            aria-pressed={filterTab === 'all'}
            onClick={() => setFilterTab('all')}
            className={`rm-press px-3 min-h-11 shrink-0 rounded-md font-medium transition-colors cursor-pointer h-auto py-2 tabular-nums ${
              filterTab === 'all'
                ? 'bg-card text-foreground border border-border'
                : 'text-muted-foreground hover:text-foreground border border-transparent'
            }`}
          >
            All ({items.length})
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={filterTab === 'low'}
            onClick={() => setFilterTab('low')}
            className={`rm-press px-3 min-h-11 shrink-0 rounded-md font-medium transition-colors cursor-pointer h-auto py-2 tabular-nums ${
              filterTab === 'low'
                ? 'bg-primary text-primary-foreground font-semibold hover:bg-primary/90 hover:text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground border border-transparent'
            }`}
          >
            Low ({lowStockCount})
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={filterTab === 'out'}
            onClick={() => setFilterTab('out')}
            className={`rm-press px-3 min-h-11 shrink-0 rounded-md font-medium transition-colors cursor-pointer h-auto py-2 tabular-nums ${
              filterTab === 'out'
                ? 'bg-destructive text-destructive-foreground font-semibold hover:bg-destructive/90 hover:text-destructive-foreground'
                : 'text-muted-foreground hover:text-foreground border border-transparent'
            }`}
          >
            Out ({outOfStockCount})
          </Button>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full xl:w-auto">
          <search className="relative flex-1 xl:w-56">
            <label htmlFor="pantry-search" className="sr-only">
              Search pantry items
            </label>
            <Search
              className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <Input
              id="pantry-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pantry items..."
              className="w-full pl-9 pr-3 min-h-[44px] rounded-xl border border-border text-base sm:text-xs bg-card text-foreground placeholder:text-muted-foreground"
            />
          </search>

          <div className="w-full sm:w-[196px] shrink-0">
            <span id="pantry-sort-label" className="sr-only">
              Sort pantry items
            </span>
            <Select
              value={sortOption}
              onValueChange={(value) => setSortOption(value as SortOption)}
            >
              <SelectTrigger
                id="pantry-sort"
                aria-labelledby="pantry-sort-label"
                className="w-full h-11 min-h-[44px] rounded-xl border-border bg-card text-foreground text-sm sm:text-xs font-medium cursor-pointer"
              >
                <SelectValue placeholder="Sort items" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                align="end"
                className="bg-popover text-popover-foreground border-border rounded-xl shadow-none"
              >
                <SelectItem value="urgency" className="min-h-11 cursor-pointer text-xs">
                  Sort: Urgency
                </SelectItem>
                <SelectItem value="name" className="min-h-11 cursor-pointer text-xs">
                  Sort: Name (A-Z)
                </SelectItem>
                <SelectItem value="recent" className="min-h-11 cursor-pointer text-xs">
                  Sort: Recently Updated
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Hairline Divided Pantry Shelf List */}
      <div className="divide-y divide-border/60">
        {isLoading ? (
          <div role="status" className="p-12 text-center text-muted-foreground text-sm space-y-2">
            <div
              className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full motion-safe:animate-spin mx-auto"
              aria-hidden="true"
            />
            <p>Loading communal pantry…</p>
          </div>
        ) : filteredAndSortedItems.length === 0 ? (
          <div className="p-10 text-center space-y-3 bg-surface-container-low/20">
            <PackageOpen
              className="w-10 h-10 text-muted-foreground/60 mx-auto"
              aria-hidden="true"
            />
            <p className="text-sm font-bold text-foreground">
              {searchQuery || filterTab !== 'all'
                ? 'No matching supplies found'
                : 'Your pantry is empty'}
            </p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              {searchQuery || filterTab !== 'all'
                ? 'Try adjusting your search terms or filter tab.'
                : 'Start tracking domestic supplies by adding your first household staple.'}
            </p>
            {searchQuery || filterTab !== 'all' ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  setFilterTab('all');
                }}
                className="inline-flex items-center gap-1.5 px-4 min-h-11 border-border bg-card hover:bg-surface-container text-foreground text-xs font-medium rounded-lg shadow-none cursor-pointer"
              >
                Clear search &amp; filters
              </Button>
            ) : (
              <Button
                type="button"
                onClick={onAddNewItem}
                className="rm-press inline-flex items-center gap-1.5 px-4 min-h-11 bg-primary hover:opacity-90 text-primary-foreground text-xs font-semibold rounded-lg shadow-none transition-opacity cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add First Supply</span>
              </Button>
            )}
          </div>
        ) : (
          filteredAndSortedItems.map((item) => {
            const { status, percent: gaugePercent } = computeStockMetrics(
              item.quantity,
              item.lowThreshold
            );
            const isOut = status === 'out';
            const isLow = status === 'low';

            return (
              <div
                key={item.inventoryItemId}
                className={`px-4 sm:px-5 py-4 hover:bg-surface-container-low/40 motion-safe:transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isOut ? 'bg-destructive/5' : ''
                }`}
              >
                {/* Left: Item Info + Gauge */}
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                      isOut
                        ? 'bg-destructive/10 text-destructive border-destructive/25'
                        : isLow
                          ? 'bg-primary/10 text-primary border-primary/25'
                          : 'bg-surface-container text-muted-foreground border-border'
                    }`}
                    aria-hidden="true"
                  >
                    <Package className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-sm sm:text-base text-foreground truncate">
                        {item.name}
                      </h3>

                      {isOut ? (
                        <Badge
                          variant="destructive"
                          className="px-2 py-0.5 rounded-md text-xs font-medium tabular-nums"
                        >
                          Out
                        </Badge>
                      ) : isLow ? (
                        <Badge
                          variant="outline"
                          className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border-primary/25 text-xs font-medium tabular-nums"
                        >
                          Low · min {item.lowThreshold}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="px-2 py-0.5 rounded-md bg-surface-container text-muted-foreground border-border text-xs font-medium tabular-nums"
                        >
                          OK · min {item.lowThreshold}
                        </Badge>
                      )}
                    </div>

                    {/* Gauge Progress Bar */}
                    <div className="mt-1.5 flex items-center gap-2.5 max-w-xs">
                      <div
                        role="progressbar"
                        aria-label={`${item.name} stock level`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={gaugePercent}
                        className="flex-1 h-1.5 rounded-full bg-surface-container overflow-hidden"
                      >
                        <div
                          className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300 ${
                            isOut
                              ? 'bg-destructive'
                              : isLow
                                ? 'bg-primary'
                                : 'bg-muted-foreground/50'
                          }`}
                          style={{ width: `${gaugePercent}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0 tabular-nums">
                        {gaugePercent}%
                      </span>
                    </div>

                    {/* Metadata: Last Restocked / Updated */}
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                      <History
                        className="w-3.5 h-3.5 text-muted-foreground/70"
                        aria-hidden="true"
                      />
                      <span>Updated {formatRelativeTime(item.updatedAt || item.lastUpdated)}</span>
                    </p>
                  </div>
                </div>

                {/* Right: Tactile Stepper [-] [N] [+] & Cart / Edit actions */}
                <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                  <div className="inline-flex items-center border border-border rounded-xl bg-card shadow-2xs overflow-hidden">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={item.quantity === 0}
                      onClick={() => onUpdateQuantity(item, -1)}
                      aria-label={`Decrease ${item.name} quantity`}
                      className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-none flex items-center justify-center text-muted-foreground hover:bg-surface-container hover:text-foreground active:bg-surface-container-high motion-safe:transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Minus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    </Button>

                    <span
                      aria-label={`${item.name} quantity: ${item.quantity}`}
                      className="min-w-9 px-1 text-center text-xs sm:text-sm font-bold text-foreground tabular-nums"
                    >
                      {item.quantity}
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onUpdateQuantity(item, 1)}
                      aria-label={`Increase ${item.name} quantity`}
                      className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-none flex items-center justify-center text-muted-foreground hover:bg-surface-container hover:text-foreground active:bg-surface-container-high motion-safe:transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onAddToCart(item)}
                    title="Add to shopping cart"
                    aria-label={`Add ${item.name} to shopping cart`}
                    className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-xl text-primary bg-primary/10 hover:bg-primary/20 flex items-center justify-center motion-safe:transition-colors cursor-pointer motion-safe:active:scale-95"
                  >
                    <ShoppingCart className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onEditItem(item)}
                    title="Edit supply details"
                    aria-label={`Edit ${item.name}`}
                    className="h-11 w-11 min-h-[44px] min-w-[44px] rounded-xl text-muted-foreground hover:bg-surface-container flex items-center justify-center motion-safe:transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Subtle Domestic Memo Banner */}
      <div className="px-4 sm:px-5 py-3 bg-surface-container/50 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
        <Lightbulb className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
        <span>Dropping below the minimum triggers a restock alert automatically.</span>
      </div>
    </Card>
  );
}

export default CommunalPantryShelf;
