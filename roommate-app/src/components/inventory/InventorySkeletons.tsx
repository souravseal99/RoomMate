import { Skeleton } from '@/components/ui/skeleton';

export function InventoryPantrySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading communal pantry"
      className="space-y-6 motion-safe:animate-pulse"
    >
      {/* Pantry Shelf Card Skeleton (no duplicate hero skeleton) */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <Skeleton className="h-11 w-20 rounded-lg" />
            <Skeleton className="h-11 w-20 rounded-lg" />
            <Skeleton className="h-11 w-20 rounded-lg" />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Skeleton className="h-11 flex-1 sm:w-48 rounded-lg" />
            <Skeleton className="h-11 w-28 rounded-lg" />
          </div>
        </div>
        <div className="divide-y divide-border/60">
          <Skeleton className="h-24 w-full rounded-none" />
          <Skeleton className="h-24 w-full rounded-none" />
          <Skeleton className="h-24 w-full rounded-none" />
          <Skeleton className="h-24 w-full rounded-none" />
        </div>
      </div>
    </div>
  );
}

export function InventoryShoppingSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading shared shopping cart"
      className="space-y-4 motion-safe:animate-pulse"
    >
      <Skeleton className="h-96 w-full rounded-xl bg-card border border-border" />
    </div>
  );
}
