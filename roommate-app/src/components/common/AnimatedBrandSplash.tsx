import { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/utils';

interface AnimatedBrandSplashProps {
  isReady: boolean;
  onBypass?: () => void;
  className?: string;
}

export function AnimatedBrandSplash({
  isReady,
  onBypass,
  className,
}: Readonly<AnimatedBrandSplashProps>) {
  const [elapsed, setElapsed] = useState(0);
  const [isExited, setIsExited] = useState(isReady);

  useEffect(() => {
    if (isReady) {
      const timer = setTimeout(() => setIsExited(true), 600);
      return () => clearTimeout(timer);
    }

    const interval = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isReady]);

  if (isExited && isReady) {
    return null;
  }

  const isColdStart = elapsed >= 3;
  const showBypass = elapsed >= 12;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading RoomMate"
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-background transition-all duration-700 ease-out select-none overflow-hidden',
        isReady ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100',
        className
      )}
    >
      {/* Single ambient glow to keep GPU compositing lightweight on mobile */}
      <div
        aria-hidden="true"
        className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-primary/15 blur-3xl pointer-events-none motion-safe:animate-hearth-radiance"
      />

      <div className="relative z-10 flex flex-col items-center max-w-sm w-full text-center">
        {/* Pulse rings beneath the RoomMate emblem */}
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute w-28 h-28 sm:w-36 sm:h-36 rounded-full border border-primary/25 motion-safe:animate-hearth-ripple pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute w-28 h-28 sm:w-36 sm:h-36 rounded-full border border-secondary/25 motion-safe:animate-hearth-ripple [animation-delay:1.2s] pointer-events-none"
          />

          <div className="relative motion-safe:animate-brand-float-organic cursor-default select-none my-2">
            <img
              src="/branding/logo-mark.png"
              alt="RoomMate emblem"
              width={128}
              height={128}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              className="w-24 h-24 sm:w-32 sm:h-32 object-contain select-none"
            />
          </div>
        </div>

        {/* Brand wordmark */}
        <div className="mt-5 space-y-1">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground font-display">
              RoomMate
            </h1>
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-primary motion-safe:animate-ping"
            />
          </div>
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.18em] font-mono">
            Household Hub
          </p>
        </div>

        {/* Slim progress track + status pill */}
        <div className="mt-8 flex flex-col items-center gap-3.5 w-full">
          <div
            aria-hidden="true"
            className="h-1 w-44 sm:w-52 rounded-full bg-border/60 overflow-hidden relative"
          >
            <div className="h-full w-1/3 bg-gradient-to-r from-primary via-secondary to-primary rounded-full motion-safe:animate-fluid-track" />
          </div>

          <div className="min-h-[48px] flex flex-col items-center justify-center">
            {!isColdStart ? (
              <div className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-border/60 text-xs font-semibold text-foreground flex items-center gap-2 shadow-2xs motion-safe:animate-in motion-safe:fade-in duration-300">
                <Sparkles
                  className="w-3.5 h-3.5 text-primary motion-safe:animate-pulse"
                  aria-hidden="true"
                />
                <span>Opening your shared home...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 duration-300">
                <div className="px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-xs font-bold text-primary flex items-center gap-2 shadow-2xs">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                  </span>
                  <span>Waking up your household server...</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-tight max-w-[270px] mt-0.5">
                  Free-tier servers take ~30s on first wake. Thanks for waiting!
                </p>
              </div>
            )}
          </div>

          {showBypass && onBypass && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBypass}
              className="mt-1 rounded-full text-xs font-semibold text-primary hover:text-primary border-border/60 hover:bg-surface-container inline-flex items-center gap-1.5 cursor-pointer motion-safe:active:scale-95 motion-safe:animate-in motion-safe:fade-in"
            >
              <span>Continue to sign in</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <div className="absolute bottom-6 flex items-center gap-1.5 text-[10px] text-muted-foreground tracking-widest uppercase font-semibold font-mono">
        <Home className="w-3 h-3 text-primary/70" aria-hidden="true" />
        <span>Shared Living · Since 2026</span>
      </div>
    </div>
  );
}
