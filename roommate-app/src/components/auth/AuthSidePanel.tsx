import { Home, Lock, Pin, Receipt, ShieldCheck, Sparkles, Wifi } from 'lucide-react';

export function AuthSidePanel() {
  return (
    <aside className="lg:col-span-5 flex flex-col gap-6">
      {/* Physical Domestic Sticky Note pinned with tape */}
      <div className="relative bg-[#FEF9C3] dark:bg-amber-950/40 border border-[#FDE047] dark:border-amber-700/50 rounded-2xl p-6 shadow-lg rotate-[1deg] hover:rotate-0 transition-transform duration-300 text-amber-950 dark:text-amber-100">
        <div
          className="absolute -top-3 left-8 w-20 h-5 bg-[#FDE047]/80 dark:bg-amber-700/60 rounded-xs shadow-xs border border-amber-300/60 rotate-[-2deg] pointer-events-none"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-bold text-amber-900/80 dark:text-amber-200 uppercase tracking-widest">
            Household Activity Sealed
          </span>
          <div className="flex items-center gap-1 text-amber-800 dark:text-amber-300 text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            <span>Protected</span>
          </div>
        </div>
        <p className="text-sm font-normal leading-relaxed italic mb-4">
          “Communal memos, morning grocery drops, and fridge notes are only accessible to verified
          flatmates. Sign in to view and post updates for Flat 4B.”
        </p>
        <div className="flex items-center justify-between pt-3 border-t border-amber-200/80 dark:border-amber-800/60">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-amber-200 dark:bg-amber-800/80 flex items-center justify-center text-xs text-amber-900 dark:text-amber-100">
              <Home className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-semibold text-amber-900 dark:text-amber-100">
              Resident Noticeboard
            </span>
          </div>
          <Pin className="w-4 h-4 text-amber-700 dark:text-amber-300" />
        </div>
      </div>

      {/* Whiteboard / Magnetic Quick Essentials Slate */}
      <div className="bg-card rounded-2xl p-6 shadow-xs border border-border flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
            <span className="text-xs font-bold text-foreground uppercase tracking-wider">
              Domestic Preview Locked
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground font-medium">Requires Sign-in</span>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low border border-border/40">
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
              <Wifi className="w-4 h-4 text-primary" />
              <span className="font-medium text-foreground">Communal Wi-Fi &amp; Password</span>
            </div>
            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low border border-border/40">
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="font-medium text-foreground">
                Today&apos;s Cleaning &amp; Chore Wheel
              </span>
            </div>
            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low border border-border/40">
            <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
              <Receipt className="w-4 h-4 text-primary" />
              <span className="font-medium text-foreground">Flat Expenses &amp; Ledger</span>
            </div>
            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* Cozy Domestic Guarantee Card */}
      <div className="p-5 rounded-2xl bg-surface-container-low border border-border/60 shadow-xs flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-xs">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-foreground">Gentle Domestic Agreement</span>
          <span className="text-[11px] text-muted-foreground leading-relaxed">
            All household ledgers, rosters, and door logs are strictly private to confirmed
            flatmates. No uninvited guests, no public feeds.
          </span>
        </div>
      </div>
    </aside>
  );
}
