import { Check, Palette } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { ThemeConfig } from '@/types/themeTypes';

interface AppearanceThemeCardProps {
  themeName: string;
  availableThemes: ThemeConfig[];
  onSelectTheme: (name: ThemeConfig['name']) => void;
}

export function AppearanceThemeCard({
  themeName,
  availableThemes,
  onSelectTheme,
}: Readonly<AppearanceThemeCardProps>) {
  return (
    <Card className="rounded-xl p-5 sm:p-6 bg-card border-border shadow-none gap-4">
      <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
        <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Palette className="w-4 h-4 stroke-[2.2]" />
        </span>
        <div>
          <h2 className="font-display font-bold text-base text-foreground">
            Appearance &amp; Theme Engine
          </h2>
          <p className="text-xs text-muted-foreground">
            Instant zero-flash visual theming across all screens
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        {availableThemes.map((theme) => {
          const isSelected = themeName === theme.name;
          return (
            <button
              key={theme.name}
              type="button"
              onClick={() => onSelectTheme(theme.name)}
              className={`min-h-11 p-3.5 rounded-xl border text-left transition-colors cursor-pointer active:scale-95 flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'bg-primary/10 border-primary'
                  : 'bg-surface-container-low border-border/60 hover:bg-surface-container'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className="w-5 h-5 rounded-full border border-black/20 shadow-2xs"
                  style={{ backgroundColor: theme.swatch }}
                />
                {isSelected && (
                  <div className="w-4 h-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>
              <div>
                <p className="font-display font-bold text-xs text-foreground leading-tight">
                  {theme.label}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{theme.fontLabel}</p>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
