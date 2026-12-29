import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Home,
  Building,
  ChevronDown,
  Check,
  LogOut,
  Palette,
  Plus,
  Settings,
  User,
} from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import useHousehold from '@/hooks/useHousehold';
import { useTheme } from '@/contexts/ThemeContext';
import { getInitials } from '@/utils/utils';
import { NotificationBell } from '@/components/notifications/NotificationBell';

export function AppHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const { name, email, logout } = useAuth();
  const { households, activeHousehold, switchActiveHousehold, hasActiveHousehold } = useHousehold();
  const { themeName, setTheme, availableThemes } = useTheme();

  const [isSpaceMenuOpen, setIsSpaceMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const spaceMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (spaceMenuRef.current && !spaceMenuRef.current.contains(event.target as Node)) {
        setIsSpaceMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayName = name || 'Roommate User';
  const displayEmail = email || 'user@example.com';
  const initials = getInitials(displayName);

  const householdName = hasActiveHousehold
    ? activeHousehold?.name || 'My Household'
    : 'Select Household';

  const navItems = [
    { label: 'Overview', path: '/dashboard' },
    { label: 'Spaces', path: '/households' },
    { label: 'Expenses', path: '/expenses' },
    { label: 'Chores', path: '/chores' },
    { label: 'Pantry', path: '/inventory' },
  ];

  const isNavActive = (item: (typeof navItems)[0]) => {
    if (item.path === '/dashboard') {
      return currentPath === '/' || currentPath === '/dashboard';
    }
    return currentPath.startsWith(item.path);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background border-b border-border transition-colors">
      <div className="h-16 max-w-7xl mx-auto px-4 sm:px-6 md:px-8 flex items-center justify-between gap-3">
        {/* Left: Brand + Active Space Switcher */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
            aria-label="RoomMate Home"
          >
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <Home className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
            </div>
            <span className="font-bold text-base tracking-tight text-foreground leading-none">
              RoomMate
            </span>
          </Link>

          <div className="relative shrink-0 hidden md:block" ref={spaceMenuRef}>
            <button
              type="button"
              onClick={() => setIsSpaceMenuOpen(!isSpaceMenuOpen)}
              className="flex items-center gap-2 bg-surface-container hover:bg-surface-container-high px-3 rounded-full border border-border text-foreground transition-colors cursor-pointer min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Active space. Click to switch."
              aria-expanded={isSpaceMenuOpen}
            >
              <Building className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold truncate max-w-[140px]">{householdName}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-muted-foreground shrink-0 motion-safe:transition-transform ${
                  isSpaceMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isSpaceMenuOpen && (
              <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-card border border-border shadow-md p-2 z-50 text-card-foreground">
                <div className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                  Your spaces
                </div>

                <div className="space-y-1 max-h-56 overflow-y-auto">
                  {households.map((h) => {
                    const isCurrent = h.householdId === activeHousehold?.householdId;
                    return (
                      <button
                        key={h.householdId}
                        type="button"
                        onClick={() => {
                          switchActiveHousehold(h.householdId);
                          setIsSpaceMenuOpen(false);
                        }}
                        className={`w-full min-h-11 px-2.5 py-2 rounded-xl flex items-center justify-between text-xs transition-colors cursor-pointer text-left ${
                          isCurrent
                            ? 'bg-primary-container text-foreground font-semibold'
                            : 'hover:bg-surface-container text-foreground'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Building className="w-4 h-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{h.name}</span>
                        </div>
                        {isCurrent && <Check className="w-4 h-4 text-primary shrink-0 ml-2" />}
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-border mt-1.5 pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSpaceMenuOpen(false);
                      navigate('/households');
                    }}
                    className="w-full min-h-11 px-2.5 py-1.5 rounded-xl hover:bg-surface-container flex items-center gap-2 text-xs font-semibold text-primary transition-colors cursor-pointer text-left"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Manage spaces</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Minimal Desktop Navigation */}
        <nav
          aria-label="Main Navigation"
          className="hidden lg:flex items-center gap-1 p-1 bg-surface-container rounded-full border border-border shrink-0"
        >
          {navItems.map((item) => {
            const active = isNavActive(item);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`px-3.5 rounded-full text-xs font-semibold transition-colors min-h-9 flex items-center justify-center select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-card'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Notifications & Profile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <NotificationBell />

          <div className="relative" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              aria-label="User Profile"
              aria-expanded={isProfileMenuOpen}
              className={`min-h-11 flex items-center gap-2 pl-1.5 py-1 pr-3 border rounded-full cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isProfileMenuOpen || location.pathname === '/profile'
                  ? 'bg-primary-container border-primary/50'
                  : 'bg-surface-container hover:bg-surface-container-high border-border'
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs">
                {initials}
              </div>
              <div className="hidden sm:flex flex-col text-left leading-tight min-w-0">
                <span className="text-xs font-semibold text-foreground truncate max-w-[110px]">
                  {displayName}
                </span>
                <span className="text-[11px] text-muted-foreground truncate max-w-[110px]">
                  {hasActiveHousehold ? activeHousehold?.name || 'Member' : 'No space'}
                </span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-muted-foreground hidden sm:inline motion-safe:transition-transform ${
                  isProfileMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-card border border-border shadow-md p-2 z-50 text-card-foreground">
                <div className="p-2 flex items-center gap-2.5 border-b border-border pb-2.5 mb-1.5">
                  <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">{displayEmail}</p>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/profile');
                      setIsProfileMenuOpen(false);
                    }}
                    className={`w-full min-h-11 px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer text-left ${
                      location.pathname === '/profile'
                        ? 'bg-primary-container text-foreground font-semibold'
                        : 'hover:bg-surface-container text-foreground'
                    }`}
                  >
                    <User className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    <span>Profile &amp; Security</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigate('/households');
                      setIsProfileMenuOpen(false);
                    }}
                    className={`w-full min-h-11 px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer text-left ${
                      location.pathname === '/households'
                        ? 'bg-primary-container text-foreground font-semibold'
                        : 'hover:bg-surface-container text-foreground'
                    }`}
                  >
                    <Building className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    <span>My Spaces &amp; Households</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      navigate('/settings');
                    }}
                    className={`w-full min-h-11 px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer text-left ${
                      location.pathname === '/settings'
                        ? 'bg-primary-container text-foreground font-semibold'
                        : 'hover:bg-surface-container text-foreground'
                    }`}
                  >
                    <Settings className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    <span>Settings &amp; UPI</span>
                  </button>

                  <div className="px-2.5 py-2 border-t border-b border-border my-1 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Palette className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                      <span>Theme</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {availableThemes.map((theme) => {
                        const isSelected = themeName === theme.name;
                        return (
                          <button
                            key={theme.name}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setTheme(theme.name)}
                            className={`w-full min-h-10 px-2 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-primary-container text-foreground font-semibold'
                                : 'hover:bg-surface-container text-foreground'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-border"
                                style={{ backgroundColor: theme.swatch }}
                                aria-hidden="true"
                              />
                              <span>{theme.label}</span>
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      logout();
                    }}
                    className="w-full min-h-11 px-2.5 py-1.5 rounded-xl hover:bg-destructive/10 text-destructive flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
