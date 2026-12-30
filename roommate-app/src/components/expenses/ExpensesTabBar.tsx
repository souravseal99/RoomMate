import { Receipt, GitFork, PieChart, FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export type ExpensesTabId =
  'tab-active-ledger' | 'tab-payback-routes' | 'tab-spend-caps' | 'tab-receipts';

interface ExpensesTabBarProps {
  activeTab: ExpensesTabId;
  onTabChange: (tabId: ExpensesTabId) => void;
  badgeCount?: {
    ledgerCount?: number;
    debtsCount?: number;
    receiptsCount?: number;
  };
}

export function ExpensesTabBar({ activeTab, onTabChange, badgeCount = {} }: ExpensesTabBarProps) {
  const tabs = [
    {
      id: 'tab-active-ledger' as ExpensesTabId,
      label: 'Active Ledger',
      icon: Receipt,
      badge: badgeCount.ledgerCount,
    },
    {
      id: 'tab-payback-routes' as ExpensesTabId,
      label: 'Payback Routes & Graph',
      icon: GitFork,
      badge: badgeCount.debtsCount,
    },
    {
      id: 'tab-spend-caps' as ExpensesTabId,
      label: 'Spend Caps & Budgets',
      icon: PieChart,
    },
    {
      id: 'tab-receipts' as ExpensesTabId,
      label: 'Receipts Vault',
      icon: FileText,
      badge: badgeCount.receiptsCount,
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
    <Card className="w-full bg-card rounded-xl p-1 border border-border shadow-none overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth">
      <div
        role="tablist"
        aria-label="Expenses and settlement sections"
        aria-orientation="horizontal"
        className="flex items-center gap-1 min-w-max pr-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <Button
              key={tab.id}
              id={tab.id}
              type="button"
              variant={isActive ? 'default' : 'ghost'}
              role="tab"
              aria-selected={isActive}
              aria-controls={`${tab.id}-panel`}
              tabIndex={isActive ? 0 : -1}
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
              className={`rm-press px-4 min-h-11 rounded-lg text-xs transition-colors flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                isActive
                  ? 'bg-primary text-primary-foreground font-semibold hover:bg-primary/90 hover:text-primary-foreground'
                  : 'text-muted-foreground hover:bg-surface-container hover:text-foreground font-medium'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <Badge
                  variant={isActive ? 'secondary' : 'outline'}
                  className={`px-1.5 py-0.5 rounded-full text-xs font-medium leading-none tabular-nums ${
                    isActive
                      ? 'bg-primary-foreground text-primary border-transparent'
                      : 'bg-surface-container text-muted-foreground border-transparent'
                  }`}
                >
                  {tab.badge}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>
    </Card>
  );
}

export default ExpensesTabBar;
