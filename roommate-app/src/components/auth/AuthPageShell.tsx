import type { ReactNode } from 'react';
import { Home } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { AuthSidePanel } from './AuthSidePanel';

interface AuthPageShellProps {
  children: ReactNode;
}

/**
 * Minimal Warm Editorial shell for public auth entry flows (/login, /register).
 */
export function AuthPageShell({ children }: Readonly<AuthPageShellProps>) {
  const { themeName, setTheme, availableThemes } = useTheme();

  return (
    <div className="min-h-screen w-full flex flex-col bg-background text-foreground font-sans selection:bg-primary/20 transition-colors">
      {/* Minimal Top Bar */}
      <header className="w-full">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <Home className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </div>
            <span className="font-bold text-base tracking-tight text-foreground">RoomMate</span>
          </div>

          <div
            role="group"
            aria-label="Theme switcher"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container border border-border"
          >
            {availableThemes.map((theme) => {
              const isActive = theme.name === themeName;
              return (
                <button
                  key={theme.name}
                  type="button"
                  onClick={() => setTheme(theme.name)}
                  aria-label={`Switch to ${theme.label.toLowerCase()} mode`}
                  aria-pressed={isActive}
                  title={theme.label}
                  className={`min-h-11 min-w-11 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isActive
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-border shrink-0"
                    style={{ backgroundColor: theme.swatch }}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{theme.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Open Editorial Split Canvas */}
      <main className="flex-1 w-full flex items-center px-5 sm:px-8 py-3">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <AuthSidePanel />
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 flex justify-center lg:justify-end">
            <div className="w-full max-w-md bg-card rounded-xl p-6 border border-border flex flex-col gap-4">
              {children}
            </div>
          </div>
        </div>
      </main>

      {/* Honest Minimal Footer */}
      <footer className="w-full py-4">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex items-center justify-between text-xs text-muted-foreground">
          <span>RoomMate</span>
          <span>Made for flatmates, not spreadsheets</span>
        </div>
      </footer>
    </div>
  );
}
