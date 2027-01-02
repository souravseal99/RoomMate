import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Megaphone, MessageSquare, UtensilsCrossed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { KitchenTableMode } from '@/types/householdTypes';

const BOARD_MODES: Array<{
  id: KitchenTableMode;
  label: string;
  subtitle: string;
  icon: ReactNode;
  badgeClass: string;
}> = [
  {
    id: 'CHEF',
    label: 'Chef Mode',
    subtitle: "Tonight's dish & extras",
    icon: <UtensilsCrossed className="w-4 h-4" />,
    badgeClass: 'bg-primary/10 text-primary border-primary/20',
  },
  {
    id: 'QNA',
    label: 'Q&A Mode',
    subtitle: 'Flatmate questions & forum',
    icon: <MessageSquare className="w-4 h-4" />,
    badgeClass: 'bg-surface-container text-foreground border-border',
  },
  {
    id: 'NOTICE',
    label: 'Notice Mode',
    subtitle: 'House bulletin announcements',
    icon: <Megaphone className="w-4 h-4" />,
    badgeClass: 'bg-destructive/10 text-destructive border-destructive/20',
  },
];

interface KitchenTableModeMenuProps {
  activeMode: KitchenTableMode;
  onSelectMode: (mode: KitchenTableMode) => void;
}

export function KitchenTableModeMenu({
  activeMode,
  onSelectMode,
}: Readonly<KitchenTableModeMenuProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentModeConfig = BOARD_MODES.find((m) => m.id === activeMode) || BOARD_MODES[0];

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        id="kitchen-table-mode-toggle"
        type="button"
        variant="outline"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((prev) => !prev)}
        className="min-h-[44px] h-8 px-3 py-1 text-xs font-mono font-semibold text-primary bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
      >
        <span className="text-xs">{currentModeConfig.icon}</span>
        <span className="font-bold">{currentModeConfig.label}</span>
        <ChevronDown className="w-3.5 h-3.5 text-primary/70 transition-transform duration-200" />
      </Button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-card border border-border shadow-md rounded-xl p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="space-y-1">
            {BOARD_MODES.map((mode) => {
              const isSelected = activeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    onSelectMode(mode.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-lg transition-colors cursor-pointer text-left ${
                    isSelected
                      ? 'bg-muted/70 border border-border'
                      : 'hover:bg-muted/40 border border-transparent'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-base shrink-0 border ${mode.badgeClass}`}
                  >
                    {mode.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs sm:text-sm text-foreground">
                        {mode.label}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-primary stroke-[2.5]" />}
                    </div>
                    <p className="text-xs text-muted-foreground truncate leading-tight mt-0.5">
                      {mode.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
