import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, ChevronDown, ChevronUp } from 'lucide-react';
import useHousehold from '@/hooks/useHousehold';
import type { HouseholdResponse } from '@/types/householdTypes';
import {
  CurrentSpaceHeroCard,
  OtherSpaceCard,
  InviteRoommatesModal,
  CurrentSpaceHeroSkeleton,
  HouseholdEmptyState,
  CreateJoinModal,
  HouseholdSettingsModal,
  LeaveHouseholdModal,
  DeleteHouseholdModal,
  HouseholdTabBar,
  OverviewVitalsTab,
  FairnessLedgerTab,
  RosterGovernanceTab,
  InvitesNetworksTab,
  DepartureAuditTab,
} from '@/components/households';
import type { HouseholdTabId } from '@/components/households';

export default function Households() {
  const {
    households,
    activeHousehold,
    switchActiveHousehold,
    householdMembers,
    isLoading,
    isError,
    fetchAllHouseholds,
  } = useHousehold();

  const [searchParams, setSearchParams] = useSearchParams();
  const TAB_PARAM_MAP: Record<string, HouseholdTabId> = {
    overview: 'tab-vitals',
    expenses: 'tab-fairness',
    people: 'tab-roster',
    invites: 'tab-invites',
    exit: 'tab-offboarding',
  };
  const TAB_TO_PARAM: Record<HouseholdTabId, string> = {
    'tab-vitals': 'overview',
    'tab-fairness': 'expenses',
    'tab-roster': 'people',
    'tab-invites': 'invites',
    'tab-offboarding': 'exit',
  };
  const urlTabParam = (searchParams.get('tab') || '').toLowerCase();
  const activeTab: HouseholdTabId = TAB_PARAM_MAP[urlTabParam] || 'tab-vitals';

  const setActiveTab = (tab: HouseholdTabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', TAB_TO_PARAM[tab]);
    setSearchParams(next, { replace: true });
  };
  const urlCode = (searchParams.get('code') || '').trim().toUpperCase();
  const urlAction = searchParams.get('action');
  const shouldOpenFromUrl = Boolean(urlCode || urlAction === 'join');
  const urlTriggerKey = shouldOpenFromUrl ? `${urlCode}:${urlAction ?? ''}` : '';

  // Modal & Drawer controller states
  const [isCreateJoinOpen, setIsCreateJoinOpen] = useState(() => shouldOpenFromUrl);
  const [activeModalTab, setActiveModalTab] = useState<'create' | 'join'>(() =>
    shouldOpenFromUrl ? 'join' : 'create'
  );
  const [prefilledCode, setPrefilledCode] = useState(urlCode);
  const [lastUrlTrigger, setLastUrlTrigger] = useState(urlTriggerKey);
  const [showOtherSpaces, setShowOtherSpaces] = useState(false);

  if (urlTriggerKey && urlTriggerKey !== lastUrlTrigger) {
    setLastUrlTrigger(urlTriggerKey);
    setActiveModalTab('join');
    if (urlCode) {
      setPrefilledCode(urlCode);
    }
    setIsCreateJoinOpen(true);
  }

  const [inviteHousehold, setInviteHousehold] = useState<HouseholdResponse | null>(null);
  const [editHousehold, setEditHousehold] = useState<HouseholdResponse | null>(null);
  const [leaveHousehold, setLeaveHousehold] = useState<HouseholdResponse | null>(null);
  const [deleteHousehold, setDeleteHousehold] = useState<HouseholdResponse | null>(null);

  const openCreateModal = () => {
    setActiveModalTab('create');
    setIsCreateJoinOpen(true);
  };

  const openJoinModal = () => {
    setActiveModalTab('join');
    setIsCreateJoinOpen(true);
  };

  // Separate active household and other households
  const currentHousehold = useMemo(() => {
    return activeHousehold || households[0] || null;
  }, [activeHousehold, households]);

  const otherHouseholds = useMemo(() => {
    if (!currentHousehold) return [];
    return households.filter((h) => h.householdId !== currentHousehold.householdId);
  }, [households, currentHousehold]);

  if (isLoading) {
    return (
      <div className="w-full max-w-[1360px] mx-auto space-y-6">
        <CurrentSpaceHeroSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="w-full max-w-xl mx-auto my-12 rounded-xl border border-border bg-card p-6 text-center space-y-3"
      >
        <h2 className="font-display font-semibold text-base text-destructive">
          Could not load your spaces.
        </h2>
        <p className="text-xs text-muted-foreground">Please check your connection and try again.</p>
        <button
          type="button"
          onClick={() => void fetchAllHouseholds()}
          className="rm-press min-h-11 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-semibold cursor-pointer hover:opacity-90"
        >
          Retry
        </button>
      </div>
    );
  }

  if (households.length === 0) {
    return (
      <div className="w-full max-w-5xl mx-auto py-8">
        <HouseholdEmptyState onCreateClick={openCreateModal} onJoinClick={openJoinModal} />
        <CreateJoinModal
          open={isCreateJoinOpen}
          defaultTab={activeModalTab}
          initialCode={prefilledCode}
          onOpenChange={setIsCreateJoinOpen}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1220px] mx-auto space-y-6 motion-safe:animate-in motion-safe:fade-in duration-300 pb-12">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {currentHousehold ? `Viewing ${currentHousehold.name}` : ''}
      </div>

      {/* Stitch Spaces V2: 4-col sticky left rail + 8-col right tabs & panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Sticky Rail (4 cols) */}
        <aside
          aria-label="Active space and quick controls"
          className="lg:col-span-4 lg:sticky lg:top-[88px] flex flex-col gap-4 min-w-0"
        >
          {currentHousehold && (
            <CurrentSpaceHeroCard
              household={currentHousehold}
              members={householdMembers}
              onOpenInvite={() => setInviteHousehold(currentHousehold)}
              onOpenSettings={() => setEditHousehold(currentHousehold)}
            />
          )}

          {otherHouseholds.length > 0 && (
            <section
              aria-label="Other living spaces"
              className="bg-card rounded-xl p-4 border border-border space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Building2
                    className="w-4 h-4 text-muted-foreground shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="font-semibold text-sm text-foreground tabular-nums truncate">
                    Other spaces ({otherHouseholds.length})
                  </h2>
                </div>

                <button
                  type="button"
                  aria-expanded={showOtherSpaces}
                  aria-controls="other-living-spaces-grid"
                  onClick={() => setShowOtherSpaces((prev) => !prev)}
                  className="rm-press text-xs text-primary font-semibold hover:underline flex items-center gap-1 cursor-pointer min-h-11 px-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                >
                  <span>{showOtherSpaces ? 'Hide' : 'View'}</span>
                  {showOtherSpaces ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {showOtherSpaces && (
                <div
                  id="other-living-spaces-grid"
                  className="flex flex-col gap-3 pt-3 border-t border-border/60"
                >
                  {otherHouseholds.map((h) => (
                    <OtherSpaceCard
                      key={h.householdId}
                      household={h}
                      onSwitch={() => switchActiveHousehold(h.householdId)}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </aside>

        {/* Right Main Column (8 cols): Tabs + Active Tab Panel */}
        <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
          <HouseholdTabBar activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab)} />

          <div
            id={`${activeTab}-panel`}
            role="tabpanel"
            aria-labelledby={activeTab}
            tabIndex={0}
            className="w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl min-w-0"
          >
            {activeTab === 'tab-vitals' && (
              <OverviewVitalsTab
                onNavigateTab={(tab) => setActiveTab(tab as HouseholdTabId)}
                onOpenSettleModal={() => setActiveTab('tab-fairness')}
              />
            )}

            {activeTab === 'tab-fairness' && <FairnessLedgerTab />}

            {activeTab === 'tab-roster' && (
              <RosterGovernanceTab onOpenInvite={() => setInviteHousehold(currentHousehold)} />
            )}

            {activeTab === 'tab-invites' && <InvitesNetworksTab />}

            {activeTab === 'tab-offboarding' && (
              <DepartureAuditTab
                onOpenLeaveModal={() => setLeaveHousehold(currentHousehold)}
                onOpenDeleteModal={() => setDeleteHousehold(currentHousehold)}
              />
            )}
          </div>
        </div>
      </div>

      {/* MODALS */}
      {inviteHousehold && (
        <InviteRoommatesModal
          open={!!inviteHousehold}
          household={inviteHousehold}
          onOpenChange={(open) => {
            if (!open) setInviteHousehold(null);
          }}
        />
      )}

      <CreateJoinModal
        open={isCreateJoinOpen}
        defaultTab={activeModalTab}
        initialCode={prefilledCode}
        onOpenChange={setIsCreateJoinOpen}
      />

      {editHousehold && (
        <HouseholdSettingsModal
          open={!!editHousehold}
          household={editHousehold}
          onOpenChange={(open) => {
            if (!open) setEditHousehold(null);
          }}
        />
      )}

      {leaveHousehold && (
        <LeaveHouseholdModal
          open={!!leaveHousehold}
          household={leaveHousehold}
          onOpenChange={(open) => {
            if (!open) setLeaveHousehold(null);
          }}
        />
      )}

      {deleteHousehold && (
        <DeleteHouseholdModal
          open={!!deleteHousehold}
          household={deleteHousehold}
          onOpenChange={(open) => {
            if (!open) setDeleteHousehold(null);
          }}
        />
      )}
    </div>
  );
}
