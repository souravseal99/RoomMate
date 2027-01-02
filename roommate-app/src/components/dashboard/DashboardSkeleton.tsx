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

      {/* 2. Collapsed Kitchen Table Skeleton (right below header, matching Stitch default) */}
      <Skeleton className="h-14 w-full rounded-xl bg-card border border-border" />

      {/* 3. Balanced 3-Column Grid Skeleton (4 / 4 / 4 cols on desktop, 2 col tablet, 1 col mobile) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-start w-full">
        {/* Column 1 (4 cols): Chores */}
        <div className="lg:col-span-4 rounded-xl bg-card border border-border p-5 space-y-3">
          <Skeleton className="h-5 w-24 bg-surface-container" />
          <Skeleton className="h-20 w-full rounded-lg bg-surface-container/70" />
          <Skeleton className="h-14 w-full rounded-lg bg-surface-container/50" />
        </div>

        {/* Column 2 (4 cols): House Ledger */}
        <div className="lg:col-span-4 rounded-xl bg-card border border-border p-5 space-y-4">
          <Skeleton className="h-5 w-32 bg-surface-container" />
          <Skeleton className="h-14 w-full rounded-lg bg-surface-container/70" />
          <Skeleton className="h-14 w-full rounded-lg bg-surface-container/50" />
          <Skeleton className="h-10 w-full rounded-lg bg-surface-container/40" />
        </div>

        {/* Column 3 (4 cols): Pantry + Activity */}
        <div className="md:col-span-2 lg:col-span-4 space-y-5">
          <div className="rounded-xl bg-card border border-border p-5 space-y-3">
            <Skeleton className="h-5 w-20 bg-surface-container" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/60" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/40" />
          </div>

          <div className="rounded-xl bg-card border border-border p-5 space-y-3">
            <Skeleton className="h-5 w-24 bg-surface-container" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/60" />
            <Skeleton className="h-10 w-full rounded-lg bg-surface-container/40" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardSkeleton;
