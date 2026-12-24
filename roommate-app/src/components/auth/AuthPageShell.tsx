import type { ReactNode } from 'react';
import { Home, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { AuthSidePanel } from './AuthSidePanel';

interface AuthPageShellProps {
  children: ReactNode;
}

/**
 * Persistent full-page chrome for auth flows (SRP).
 * Never unmounts when switching between Sign In and Create Account.
 */
export function AuthPageShell({ children }: Readonly<AuthPageShellProps>) {
  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-surface text-foreground font-sans selection:bg-primary/20">
      {/* Top Glass Header */}
      <header className="sticky top-0 z-40 w-full bg-surface/90 backdrop-blur-xl border-b border-border shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-xs">
              <Home className="w-4 h-4" />
            </div>
            <span className="font-bold text-base tracking-tight text-foreground">RoomMate</span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold tracking-wider uppercase">
              Co-Living OS
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() =>
                toast.info('Passkey Support', {
                  description: 'Passkeys link your TouchID/FaceID directly to your flat.',
                })
              }
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Help with Passkey
            </button>
            <button
              type="button"
              onClick={() =>
                toast.info('Support Desk', {
                  description: 'Contact your house admin for code resets.',
                })
              }
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Support
            </button>
            <div className="w-8 h-8 rounded-full bg-surface-container-high border border-border flex items-center justify-center text-muted-foreground">
              <KeyRound className="w-4 h-4 text-primary" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Canvas */}
      <main className="w-full flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="w-full max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-card rounded-2xl p-4 sm:p-6 md:p-8 shadow-xl border border-border flex flex-col gap-6">
              {children}
            </div>
            <AuthSidePanel />
          </div>
        </div>
      </main>

      {/* Auth Footer */}
      <footer className="w-full bg-surface-container-low/60 border-t border-border py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Home className="w-3.5 h-3.5 text-primary" />
            <span>RoomMate • Built for smart households</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() =>
                toast.info('Flat Terms', {
                  description: 'Household rules established by flatmates.',
                })
              }
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Flat Terms
            </button>
            <button
              type="button"
              onClick={() =>
                toast.info('Privacy & Keys', { description: 'Encrypted domestic data privacy.' })
              }
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Privacy &amp; Keys
            </button>
            <button
              type="button"
              onClick={() =>
                toast.info('Resident Help Desk', {
                  description: 'Need flat onboarding assistance?',
                })
              }
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Resident Help Desk
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
