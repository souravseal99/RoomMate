import { Home } from 'lucide-react';

interface AppBrandLoaderProps {
  label?: string;
}

/**
 * Centered animated brand pulse fallback shown during initial auth checks
 * and route-level lazy loading (including first landing on /login).
 */
export function AppBrandLoader({ label = 'Bento Home Hub' }: Readonly<AppBrandLoaderProps>) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading RoomMate"
      className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-background px-6 text-foreground"
    >
      <div className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute h-20 w-20 rounded-2xl bg-primary/20 motion-safe:animate-ping"
        />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border-b-2 border-primary-fixed-dim bg-primary text-primary-foreground shadow-sm motion-safe:animate-pulse">
          <Home className="h-8 w-8 stroke-[2.2]" aria-hidden="true" />
        </div>
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <span className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          RoomMate
        </span>
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
          {label}
        </span>
      </div>
    </div>
  );
}
