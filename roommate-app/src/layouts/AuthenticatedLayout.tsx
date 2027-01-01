import { Outlet } from 'react-router-dom';
import { AppHeader } from '@/components/app/AppHeader';
import { AppFooter } from '@/components/app/AppFooter';
import { MobileBottomNav } from '@/components/app/sidebar/MobileBottomNav';
import { useActiveHousehold } from '@/hooks/queries/useHouseholdQueries';
import { useHouseholdSSE } from '@/hooks/useHouseholdSSE';

function AuthenticatedLayout() {
  const { activeHousehold } = useActiveHousehold();
  useHouseholdSSE(activeHousehold?.householdId);

  return (
    <div className="min-h-screen w-full flex flex-col bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      {/* Stitch Fixed Top Navigation Header */}
      <AppHeader />

      {/* Main Canvas Area */}
      <main className="flex-1 w-full pt-[68px] pb-28 lg:pb-8 flex flex-col">
        <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-6 md:px-8 py-4 sm:py-6 flex-1 flex flex-col">
          <Outlet />
        </div>
      </main>

      {/* Stitch House OS Footer */}
      <AppFooter />

      {/* Mobile Bottom Navigation Bar (visible on mobile / < lg viewports) */}
      <MobileBottomNav />
    </div>
  );
}

export default AuthenticatedLayout;
