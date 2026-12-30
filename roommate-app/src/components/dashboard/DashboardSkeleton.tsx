import { Skeleton } from '@/components/ui/skeleton';

export function DashboardSkeleton() {
  return (
    <div
      className="w-full max-w-7xl mx-auto py-1 sm:py-2 space-y-5 motion-safe:animate-pulse"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      {/* 1. Option A Header Strip Skeleton */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-4 border-b border-border">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 bg-surface-container" />
          <Skeleton className="h-7 w-36 bg-surface-container" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-11 w-32 rounded-lg bg-surface-container" />
          <Skeleton className="h-11 w-28 rounded-lg bg-surface-container" />
        </div>
      </div>

      {/* 2. 2-Column Option A Grid Skeleton (7 cols / 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
        {/* Left Wing (7 cols): Balances & Activity */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl bg-card border border-border p-5 space-y-4">
            <Skeleton className="h-5 w-36 bg-surface-container" />
            <Skeleton className="h-14 w-full rounded-lg bg-surface-container/70" />
            <Skeleton className="h-14 w-full rounded-lg bg-surface-container/50" />
          </div>

          <div className="rounded-xl bg-card border border-border p-5 space-y-3">
            <Skeleton className="h-5 w-28 bg-surface-container" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/60" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/40" />
          </div>
        </div>

        {/* Right Wing (5 cols): Next Chore & Low Stock */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl bg-card border border-border p-5 space-y-3">
            <Skeleton className="h-5 w-32 bg-surface-container" />
            <Skeleton className="h-16 w-full rounded-lg bg-surface-container/60" />
          </div>

          <div className="rounded-xl bg-card border border-border p-5 space-y-3">
            <Skeleton className="h-5 w-28 bg-surface-container" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/60" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/40" />
          </div>
        </div>
      </div>

      {/* 3. Collapsed Kitchen Table Skeleton */}
      <Skeleton className="h-12 w-full rounded-xl bg-card border border-border" />
    </div>
  );
}

export default DashboardSkeleton;
