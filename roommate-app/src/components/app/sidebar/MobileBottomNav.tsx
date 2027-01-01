import { Link, useLocation } from 'react-router-dom';
import { Home, CheckSquare, Receipt, Package, Users, Lock } from 'lucide-react';
import { cn } from '@/utils/utils';
import useHousehold from '@/hooks/useHousehold';

interface NavTab {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
}

const mobileNavTabs: NavTab[] = [
  { title: 'Overview', url: '/dashboard', icon: Home },
  { title: 'Spaces', url: '/households', icon: Users },
  { title: 'Bills', url: '/expenses', icon: Receipt },
  { title: 'Chores', url: '/chores', icon: CheckSquare },
  { title: 'Pantry', url: '/inventory', icon: Package },
];

export function MobileBottomNav() {
  const location = useLocation();
  const currentPath = location.pathname;
  const { hasActiveHousehold } = useHousehold();

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-surface border-t border-border px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom,0.5rem))] select-none transition-colors"
    >
      <div className="grid grid-cols-5 gap-1 max-w-md mx-auto w-full">
        {mobileNavTabs.map((item) => {
          const isHouseholds = item.url === '/households';
          const isDisabled = !hasActiveHousehold && !isHouseholds;

          const isActive =
            currentPath === item.url ||
            (item.url !== '/dashboard' && currentPath.startsWith(item.url));
          const Icon = item.icon;

          if (isDisabled) {
            return (
              <div
                key={item.url}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] opacity-40 cursor-not-allowed py-1 rounded-lg select-none"
                title="Create or join a household first"
              >
                <Lock className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
                <span className="text-xs tracking-tight text-muted-foreground font-medium truncate max-w-full">
                  {item.title}
                </span>
              </div>
            );
          }

          return (
            <Link
              key={item.url}
              to={item.url}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-95 cursor-pointer',
                isActive
                  ? 'bg-primary-container text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-container font-medium'
              )}
            >
              <Icon
                className={cn('w-5 h-5 shrink-0', isActive ? 'stroke-[2.4]' : 'stroke-2')}
                aria-hidden="true"
              />
              <span className="text-xs tracking-tight truncate max-w-full">{item.title}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default MobileBottomNav;
