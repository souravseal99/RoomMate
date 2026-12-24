import {
  Home,
  Wallet,
  ClipboardList,
  Utensils,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ShoppingCart,
  Loader2,
  Clock,
  Users,
  Megaphone,
  MessageSquare,
  Bell,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { useAddLowStockToCartMutation } from '@/hooks/queries/useShoppingCartQueries';
import {
  useKitchenTableQuery,
  useAcknowledgeNoticeMutation,
} from '@/hooks/queries/useHouseholdQueries';
import { getCurrentUserId } from '@/utils/jwt';
import type { InventoryItem } from '@/types/inventoryTypes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface DashboardHeroCockpitProps {
  netBalance?: number;
  urgentChoreName?: string;
  urgentChoreDueText?: string;
  lowStockItems?: InventoryItem[];
  peerDebtName?: string;
  peerDebtAmount?: number;
  peerDebtDescription?: string;
  isUserDebtor?: boolean;
  onOpenSettleModal?: () => void;
}

export function DashboardHeroCockpit({
  netBalance = 0,
  urgentChoreName,
  urgentChoreDueText,
  lowStockItems = [],
  peerDebtName = '',
  peerDebtAmount = 0,
  peerDebtDescription = 'Household Split',
  isUserDebtor = true,
  onOpenSettleModal,
}: DashboardHeroCockpitProps) {
  const navigate = useNavigate();
  const { activeHousehold, activeHouseholdId, hasActiveHousehold, householdMembers } =
    useHousehold();
  const { userId: authUserId } = useAuth();
  const currentUserId = authUserId || getCurrentUserId();
  const addLowStockMutation = useAddLowStockToCartMutation();
  const acknowledgeNoticeMutation = useAcknowledgeNoticeMutation();
  const { data: kitchenTable } = useKitchenTableQuery(activeHouseholdId);

  const activeMode = kitchenTable?.activeMode || (kitchenTable?.dishName ? 'CHEF' : null);
  const activeMeal = kitchenTable?.meal || (kitchenTable?.dishName ? kitchenTable : null);
  const activeNotice = kitchenTable?.notice;
  const activeQna = kitchenTable?.qna;

  // Mode A: CHEF
  const hasActiveDinner = !!activeMeal && activeMeal.status === 'ACTIVE';
  const attendingRsvps = activeMeal?.rsvps?.filter((r) => r.attending) || [];
  const currentUserRsvp = activeMeal?.rsvps?.find((r) => r.userId === currentUserId);
  const isUserAttending = currentUserRsvp ? currentUserRsvp.attending : false;
  const isUserChef = hasActiveDinner && activeMeal.chefId === currentUserId;
  const extraPlatesCount = typeof activeMeal?.extraPlates === 'number' ? activeMeal.extraPlates : 0;

  // Mode B: NOTICE
  const hasActiveNotice = !!activeNotice;
  const noticeAcks = activeNotice?.acknowledgments || [];
  const isUserAcked = noticeAcks.some((a) => a.userId === currentUserId);

  // Mode C: QNA
  const hasActiveQna = !!activeQna;
  const qnaReplies = activeQna?.replies || [];
  const isUserReplied = qnaReplies.some((r) => r.userId === currentUserId);
  const latestReply = qnaReplies.length > 0 ? qnaReplies[qnaReplies.length - 1] : null;

  const handleAcknowledge = () => {
    if (!activeHouseholdId) return;
    acknowledgeNoticeMutation.mutate({ householdId: activeHouseholdId });
  };

  const householdDisplayName =
    hasActiveHousehold && activeHousehold?.name
      ? activeHousehold.settings?.unitOrApt
        ? `${activeHousehold.name} • ${activeHousehold.settings.unitOrApt}`
        : activeHousehold.name
      : 'My Household';

  const isNetPositive = netBalance >= 0;
  const formattedBalance = `${isNetPositive ? '+' : '-'}$${Math.abs(netBalance).toFixed(2)}`;

  const handleAutoAddToCart = () => {
    if (!activeHouseholdId || lowStockItems.length === 0) return;
    addLowStockMutation.mutate(activeHouseholdId);
  };

  const handleScrollToDuty = () => {
    const el =
      document.getElementById('duty-card-urgent') || document.getElementById('dutyCardSourav');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      navigate('/chores');
    }
  };

  const handleScrollToKitchenTable = () => {
    const el =
      document.getElementById('kitchen-table-section') ||
      document.getElementById('kitchen-table-mode-toggle');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const memberCount = activeHousehold?.members?.length ?? householdMembers.length ?? 0;

  // Critical low stock items label
  const lowCount = lowStockItems.length;
  const lowSummary =
    lowCount > 0 ? (
      <>
        {lowStockItems.slice(0, 2).map((item, idx) => (
          <span key={item.inventoryItemId || item.name || idx}>
            {idx > 0 && ', '}
            <strong className="text-white font-medium">{item.name}</strong> ({item.quantity}
            {item.unit || ''} left)
          </span>
        ))}
      </>
    ) : (
      'All pantry essentials well stocked'
    );

  const hasPeerDebt = peerDebtAmount > 0 && !!peerDebtName;

  return (
    <Card
      aria-label="Dashboard Overview"
      className="@container w-full bg-cockpit-gradient text-white rounded-2xl p-4 sm:p-5 lg:p-6 border border-white/15 shadow-md flex flex-col gap-4 select-none relative overflow-hidden"
    >
      {/* Ambient background glow mapped to active theme's primary color */}
      <div
        aria-hidden="true"
        className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"
      />

      {/* TOP CONTEXT BAR */}
      <header className="relative z-10 flex flex-wrap items-center justify-between pb-3 border-b border-white/15 gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-black/30 border border-white/15 flex items-center justify-center text-primary-fixed shrink-0">
            <Home className="w-4 h-4 text-primary-fixed" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-lg sm:text-xl text-white tracking-tight font-display truncate">
              Today at {householdDisplayName}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {memberCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/30 border border-white/15 text-[11px] font-semibold text-white/90 font-mono">
              <Users className="w-3.5 h-3.5 text-primary-fixed" aria-hidden="true" />
              <span>
                {memberCount} {memberCount === 1 ? 'Flatmate' : 'Flatmates'}
              </span>
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/households')}
            className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 border-white/20 text-white hover:text-white text-[11px] font-semibold cursor-pointer gap-1"
          >
            <span>Spaces</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </Button>
        </div>
      </header>

      {/* VITALS GRID (UNIFIED 3-PART GRID) */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
        {/* VITAL 1: FINANCIAL BALANCE */}
        <article className="bg-white/5 border border-white/15 rounded-xl flex flex-col">
          <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-3 h-full min-h-[172px]">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-bold tracking-wider uppercase text-white/75 flex items-center gap-1.5 font-sans">
                  <Wallet className="w-3.5 h-3.5 text-primary-fixed" aria-hidden="true" />
                  Your Balance
                </h2>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full font-sans ${
                    isNetPositive
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35'
                      : 'bg-red-500/20 text-red-200 border-red-400/35'
                  }`}
                >
                  {isNetPositive ? 'In Credit' : 'You Owe'}
                </Badge>
              </div>
              <div
                className={`font-mono font-bold text-2xl sm:text-[26px] tracking-tight leading-none pt-0.5 tabular-nums ${
                  isNetPositive ? 'text-emerald-300' : 'text-primary-fixed-dim'
                }`}
              >
                {formattedBalance}
              </div>
              <p className="text-xs text-white/85 font-medium leading-snug line-clamp-2">
                {hasPeerDebt ? (
                  isUserDebtor ? (
                    <>
                      Owe {peerDebtName}{' '}
                      <strong className="text-primary-fixed-dim font-semibold tabular-nums">
                        ${peerDebtAmount.toFixed(2)}
                      </strong>{' '}
                      · {peerDebtDescription}
                    </>
                  ) : (
                    <>
                      {peerDebtName} owes you{' '}
                      <strong className="text-emerald-300 font-semibold tabular-nums">
                        ${peerDebtAmount.toFixed(2)}
                      </strong>{' '}
                      · {peerDebtDescription}
                    </>
                  )
                ) : (
                  'All settled up · No outstanding debts'
                )}
              </p>
            </div>

            <Button
              type="button"
              onClick={() => {
                if (!hasPeerDebt) {
                  navigate('/expenses');
                  return;
                }
                if (isUserDebtor) {
                  onOpenSettleModal?.();
                } else {
                  toast.info(
                    `${peerDebtName} owes you $${peerDebtAmount.toFixed(2)} — view ledger to manage`,
                    {
                      icon: <Bell className="w-4 h-4 text-primary" />,
                    }
                  );
                  navigate('/expenses');
                }
              }}
              className="mt-auto w-full min-h-[40px] py-2 px-3 rounded-lg bg-primary hover:bg-primary/90 motion-safe:active:scale-95 text-primary-foreground font-semibold text-xs tracking-tight transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer border-b-2 border-primary-fixed-dim"
            >
              {hasPeerDebt && isUserDebtor ? (
                <Zap className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : hasPeerDebt ? (
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="truncate">
                {hasPeerDebt
                  ? isUserDebtor
                    ? `Settle $${peerDebtAmount.toFixed(2)} with ${peerDebtName}`
                    : `View ${peerDebtName} ($${peerDebtAmount.toFixed(2)})`
                  : 'View House Ledger'}
              </span>
            </Button>
          </div>
        </article>

        {/* VITAL 2: COMMUNAL DUTY */}
        <article className="bg-white/5 border border-white/15 rounded-xl flex flex-col">
          <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-3 h-full min-h-[172px]">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-bold tracking-wider uppercase text-white/75 flex items-center gap-1.5 font-sans">
                  <ClipboardList
                    className="w-3.5 h-3.5 text-primary-fixed-dim"
                    aria-hidden="true"
                  />
                  Communal Duty
                </h2>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full font-sans ${
                    urgentChoreName
                      ? 'bg-primary/25 text-primary-fixed border-primary/40 motion-safe:animate-pulse'
                      : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35'
                  }`}
                >
                  {urgentChoreName ? 'Due Next' : 'All Clean'}
                </Badge>
              </div>
              <h3 className="font-bold text-sm text-white leading-tight tracking-tight pt-0.5 font-sans line-clamp-1">
                {urgentChoreName || 'All chores caught up'}
              </h3>
              <p className="text-xs text-white/85 flex items-center gap-1.5 leading-snug font-medium font-sans">
                <Clock className="w-3.5 h-3.5 text-primary-fixed-dim shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {urgentChoreDueText ||
                    (urgentChoreName ? 'Due today · Shared space' : 'No pending duties right now')}
                </span>
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleScrollToDuty}
              className="mt-auto w-full min-h-[40px] py-2 px-3 rounded-lg bg-black/40 hover:bg-black/60 hover:text-white border border-white/15 motion-safe:active:scale-95 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-primary-fixed" aria-hidden="true" />
              <span>{urgentChoreName ? 'View & Stamp Duty' : 'Open Chore Board'}</span>
            </Button>
          </div>
        </article>

        {/* VITAL 3: DYNAMIC COMMONS & FRIDGE BOARD (Chef / Notice / Q&A) */}
        <article
          role="button"
          tabIndex={0}
          aria-label="Go to Kitchen Table section"
          onClick={handleScrollToKitchenTable}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleScrollToKitchenTable();
            }
          }}
          className="bg-white/5 hover:bg-white/10 border border-white/15 hover:border-white/30 rounded-xl flex flex-col cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-fixed/60"
        >
          <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-3 h-full min-h-[172px]">
            {activeMode === 'NOTICE' && hasActiveNotice ? (
              /* STATE: NOTICE BOARD */
              <>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold tracking-wider uppercase text-white/75 flex items-center gap-1.5 font-sans">
                      <Megaphone className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      House Notice
                    </h2>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full font-sans ${
                        activeNotice.urgency === 'URGENT'
                          ? 'bg-amber-950/70 text-amber-300 border-amber-500/40'
                          : activeNotice.urgency === 'MAINTENANCE'
                            ? 'bg-blue-950/70 text-blue-300 border-blue-500/40'
                            : 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      {activeNotice.urgency === 'URGENT'
                        ? 'Urgent'
                        : activeNotice.urgency === 'MAINTENANCE'
                          ? 'Maintenance'
                          : 'Notice'}
                    </Badge>
                  </div>
                  <h3 className="font-bold text-sm text-white leading-tight tracking-tight pt-0.5 font-sans line-clamp-1">
                    {activeNotice.title}
                  </h3>
                  <p className="text-[11px] text-white/85 font-medium leading-snug flex items-center gap-1 font-sans">
                    <Clock className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                    <span>
                      Posted by {activeNotice.authorName} · {noticeAcks.length} Acknowledged
                    </span>
                  </p>
                </div>

                <div className="w-full py-2 px-3 rounded-lg bg-black/25 border border-white/10 flex items-center justify-between text-[11px] text-white/85 min-h-[38px]">
                  <span className="truncate font-medium font-sans">
                    House Bulletin ({activeNotice.urgency.toLowerCase()})
                  </span>
                  {isUserAcked ? (
                    <span className="text-emerald-400 font-semibold tracking-wide uppercase text-[10px] bg-emerald-950/40 px-2 py-0.5 rounded shrink-0 border border-emerald-500/30 font-sans flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      Seen
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAcknowledge}
                      disabled={acknowledgeNoticeMutation.isPending}
                      className="text-amber-300 hover:text-white font-semibold tracking-wide uppercase text-[10px] bg-amber-500/20 hover:bg-amber-500/30 px-2.5 py-0.5 rounded shrink-0 border border-amber-500/30 transition-colors cursor-pointer font-sans"
                    >
                      {acknowledgeNoticeMutation.isPending ? 'Marking...' : 'Acknowledge'}
                    </button>
                  )}
                </div>
              </>
            ) : activeMode === 'QNA' && hasActiveQna ? (
              /* STATE: Q&A BOARD */
              <>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold tracking-wider uppercase text-white/75 flex items-center gap-1.5 font-sans">
                      <MessageSquare className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                      Flatmate Q&A
                    </h2>
                    <Badge
                      variant="outline"
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-950/60 text-sky-300 border-sky-500/30 font-sans"
                    >
                      {isUserReplied ? 'Answered' : 'Open Query'}
                    </Badge>
                  </div>
                  <h3 className="font-bold text-sm text-white leading-tight tracking-tight pt-0.5 font-sans line-clamp-1">
                    {activeQna.question}
                  </h3>
                  <p className="text-[11px] text-white/85 font-medium leading-snug flex items-center gap-1 font-sans">
                    <Users className="w-3.5 h-3.5 text-sky-400/80 shrink-0" />
                    <span>
                      Asked by {activeQna.authorName} · {qnaReplies.length} Answer
                      {qnaReplies.length === 1 ? '' : 's'}
                    </span>
                  </p>
                </div>

                <div className="w-full py-2 px-3 rounded-lg bg-black/25 border border-white/10 flex items-center justify-between text-[11px] text-white/85 min-h-[38px]">
                  <span className="truncate font-medium font-sans">
                    {latestReply ? `"${latestReply.text}"` : 'Discussion open below'}
                  </span>
                  <span className="text-sky-300 font-semibold tracking-wide uppercase text-[10px] bg-white/5 px-2 py-0.5 rounded shrink-0 border border-white/10 font-sans">
                    {qnaReplies.length > 0 ? `${qnaReplies.length} replies` : 'Open'}
                  </span>
                </div>
              </>
            ) : (
              /* STATE: CHEF MODE (Or Default) */
              <>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold tracking-wider uppercase text-white/75 flex items-center gap-1.5 font-sans">
                      <Utensils className="w-3.5 h-3.5 text-primary-fixed" aria-hidden="true" />
                      Dinner RSVP
                    </h2>
                    {hasActiveDinner ? (
                      isUserChef ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/20 text-primary-fixed border-primary/30 font-sans"
                        >
                          Chef
                        </Badge>
                      ) : isUserAttending ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border-emerald-500/20 font-sans"
                        >
                          Going
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-white/80 border-white/20 font-sans"
                        >
                          Open RSVP
                        </Badge>
                      )
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-white/60 border-white/10 font-sans"
                      >
                        Open
                      </Badge>
                    )}
                  </div>
                  <h3 className="font-bold text-sm text-white leading-tight tracking-tight pt-0.5 font-sans line-clamp-1">
                    {hasActiveDinner ? activeMeal.dishName : 'No Dinner Planned Today'}
                  </h3>
                  <p className="text-[11px] text-white/85 font-medium leading-snug flex items-center gap-1 font-sans">
                    <Users className="w-3.5 h-3.5 text-primary-fixed shrink-0" />
                    <span>
                      {hasActiveDinner
                        ? `Tonight ${activeMeal.servingTime} · ${attendingRsvps.length} RSVP'd`
                        : 'Chef table open for grabs'}
                    </span>
                  </p>
                </div>

                <div className="w-full py-2 px-3 rounded-lg bg-black/25 border border-white/10 flex items-center justify-between text-[11px] text-white/85 min-h-[38px]">
                  <span className="truncate font-medium font-sans">
                    {hasActiveDinner
                      ? `Chef: ${activeMeal.chefName}${
                          extraPlatesCount > 0 ? ` (${extraPlatesCount} extra portions)` : ''
                        }`
                      : 'Broadcast tonight’s meal'}
                  </span>
                  <span className="text-primary-fixed font-semibold tracking-wide uppercase text-[10px] bg-white/5 px-2 py-0.5 rounded shrink-0 border border-white/10 font-sans">
                    {hasActiveDinner
                      ? isUserAttending || isUserChef
                        ? 'Confirmed'
                        : 'RSVP Open'
                      : 'Open'}
                  </span>
                </div>
              </>
            )}
          </div>
        </article>
      </div>

      {/* STREAMLINED ATTACHED LOW-STOCK FOOTER */}
      <div className="relative z-10 bg-black/25 border border-white/15 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2 min-w-0 text-white/90">
          {lowCount > 0 ? (
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate text-white/90 font-sans">
            {lowCount > 0 ? (
              <>
                <span className="font-semibold">
                  {lowCount} Critical Low{lowCount > 1 ? 's' : ''}:
                </span>{' '}
                {lowSummary}
              </>
            ) : (
              'All pantry essentials well stocked'
            )}
          </span>
        </div>
        <Button
          type="button"
          onClick={handleAutoAddToCart}
          disabled={addLowStockMutation.isPending || lowCount === 0}
          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] font-bold tracking-wide uppercase transition-colors shrink-0 flex items-center justify-center gap-1.5 self-start sm:self-auto shadow-sm cursor-pointer disabled:opacity-50"
        >
          {addLowStockMutation.isPending ? (
            <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{lowCount > 0 ? `Auto-Add to Cart (${lowCount})` : 'Pantry Stocked'}</span>
        </Button>
      </div>
    </Card>
  );
}

export default DashboardHeroCockpit;
