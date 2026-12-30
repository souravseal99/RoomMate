import { useEffect, useState, useSyncExternalStore } from 'react';
import { CalendarCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  createSquareUpMuteStore,
  isSundaySquareUpTime,
  localDateKey,
  squareUpMuteKey,
} from './sundaySquareUp';

interface SundaySquareUpBannerProps {
  userId: string;
  householdId: string;
  pendingCount: number;
  onSquareUp: () => void;
}

const muteStore = createSquareUpMuteStore(() => window.localStorage);
const MUTE_EVENT = 'roommate:sunday-square-up-muted';

function subscribeToMute(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener(MUTE_EVENT, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(MUTE_EVENT, notify);
  };
}

export function SundaySquareUpBanner({
  userId,
  householdId,
  pendingCount,
  onSquareUp,
}: SundaySquareUpBannerProps) {
  const [now, setNow] = useState(() => new Date());
  const today = localDateKey(now);
  const muteKey = userId && householdId ? squareUpMuteKey(userId, householdId) : null;
  const muted = useSyncExternalStore(
    subscribeToMute,
    () => muteKey !== null && muteStore.isMuted(muteKey, today),
    () => false
  );

  useEffect(() => {
    // Update an already-open workspace at the next minute, and immediately
    // when a suspended/background tab becomes visible again.
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 60_000);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  if (!muteKey || !isSundaySquareUpTime(now) || muted || pendingCount <= 0) return null;

  const muteForToday = () => {
    muteStore.mute(muteKey, localDateKey(new Date()));
    window.dispatchEvent(new Event(MUTE_EVENT));
  };

  return (
    <section
      aria-label="Sunday Square-Up reminder"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-container p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <CalendarCheck className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2 className="font-display text-sm font-bold text-foreground">Sunday Square-Up</h2>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {pendingCount} flatmate {pendingCount === 1 ? 'balance is' : 'balances are'} pending.
            Clear the slate for a clean Monday!
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:shrink-0">
        <Button
          type="button"
          className="min-h-[44px] flex-1 rounded-xl sm:flex-initial"
          onClick={onSquareUp}
        >
          Square Up Now
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-[44px] flex-1 rounded-xl sm:flex-initial"
          onClick={muteForToday}
        >
          Mute for today
        </Button>
      </div>
    </section>
  );
}
