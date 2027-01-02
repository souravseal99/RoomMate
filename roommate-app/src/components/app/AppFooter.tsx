import useHousehold from '@/hooks/useHousehold';

export function AppFooter() {
  const { activeHousehold, hasActiveHousehold } = useHousehold();
  const spaceName = hasActiveHousehold ? activeHousehold?.name : null;

  return (
    <footer className="hidden lg:block w-full border-t border-border mt-auto text-muted-foreground transition-colors">
      <div className="max-w-[1220px] mx-auto px-6 md:px-8 py-4 flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">RoomMate</span>
          {spaceName && (
            <>
              <span aria-hidden="true">·</span>
              <span>{spaceName}</span>
            </>
          )}
        </div>
        <span>Made for flatmates, not spreadsheets</span>
      </div>
    </footer>
  );
}
