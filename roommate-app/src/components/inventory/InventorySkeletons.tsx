import { Skeleton } from '@/components/ui/skeleton';

export function InventoryPantrySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading communal pantry"
      className="space-y-6 motion-safe:animate-pulse"
    >
      {/* Hero Assistant Skeleton */}
      <Skeleton className="h-36 w-full rounded-2xl bg-card border border-border/60" />

      {/* Pantry Shelf Card Skeleton */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="p-4 border-b border-border/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <Skeleton className="h-11 w-28 rounded-xl" />
            <Skeleton className="h-11 w-28 rounded-xl" />
            <Skeleton className="h-11 w-28 rounded-xl" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-11 w-52 rounded-xl" />
            <Skeleton className="h-11 w-36 rounded-xl" />
          </div>
        </div>
        <div className="divide-y divide-border/50">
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
      <Skeleton className="h-96 w-full rounded-2xl bg-card border border-border/60" />
    </div>
  );
}
