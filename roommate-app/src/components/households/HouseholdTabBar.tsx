import { Gauge, Scale, Users, Share2, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type HouseholdTabId =
  'tab-vitals' | 'tab-fairness' | 'tab-roster' | 'tab-invites' | 'tab-offboarding';

interface HouseholdTabBarProps {
  activeTab: HouseholdTabId;
  onTabChange: (tab: HouseholdTabId) => void;
}

export function HouseholdTabBar({ activeTab, onTabChange }: HouseholdTabBarProps) {
  const tabs = [
    {
      id: 'tab-vitals' as const,
      label: 'Overview & Living Vitals',
      icon: Gauge,
    },
    {
      id: 'tab-fairness' as const,
      label: 'Fairness & Ledger',
      icon: Scale,
    },
    {
      id: 'tab-roster' as const,
      label: 'Roster & Governance',
      icon: Users,
    },
    {
      id: 'tab-invites' as const,
      label: 'Invites & Networks',
      icon: Share2,
    },
    {
      id: 'tab-offboarding' as const,
      label: 'Departure & Exit',
      icon: LogOut,
    },
  ];

  const handleTabKeyDown = (e: {
    key: string;
    preventDefault: () => void;
    currentTarget: HTMLButtonElement;
  }) => {
    const currentIdx = tabs.findIndex((t) => t.id === activeTab);
    if (currentIdx === -1) return;

    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = tabs.length - 1;
    }

    if (nextIdx === null) return;
    e.preventDefault();
    const nextTab = tabs[nextIdx];
    onTabChange(nextTab.id);

    const tablist = e.currentTarget.closest('[role="tablist"]');
    const nextBtn = tablist?.querySelector<HTMLButtonElement>(`#${nextTab.id}`);
    if (nextBtn) {
      nextBtn.focus();
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      nextBtn.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }
  };

  return (
    <div className="w-full bg-card p-1 rounded-xl overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth border border-border">
      <div
        className="flex items-center gap-1 min-w-max pr-1"
        role="tablist"
        aria-label="Household sections"
        aria-orientation="horizontal"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <Button
              key={tab.id}
              id={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-controls={`${tab.id}-panel`}
              tabIndex={isActive ? 0 : -1}
              type="button"
              variant={isActive ? 'default' : 'ghost'}
              onKeyDown={handleTabKeyDown}
              onClick={(e) => {
                onTabChange(tab.id);
                const reduced =
                  typeof window !== 'undefined' &&
                  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                e.currentTarget.scrollIntoView({
                  behavior: reduced ? 'auto' : 'smooth',
                  block: 'nearest',
                  inline: 'nearest',
                });
              }}
              className={`rm-press px-4 py-2 min-h-11 h-auto rounded-lg text-xs transition-colors flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                isActive
                  ? 'bg-primary text-primary-foreground font-semibold hover:bg-primary/90 hover:text-primary-foreground'
                  : 'text-muted-foreground hover:bg-surface-container hover:text-foreground font-medium'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export default HouseholdTabBar;
