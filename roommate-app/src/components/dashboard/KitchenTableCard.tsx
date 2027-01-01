import { useState } from 'react';
import { UtensilsCrossed, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import useHousehold from '@/hooks/useHousehold';
import useAuth from '@/hooks/useAuth';
import { getCurrentUserId } from '@/utils/jwt';
import {
  useKitchenTableQuery,
  useBroadcastKitchenTableMutation,
  useToggleKitchenTableRsvpMutation,
  useAcknowledgeNoticeMutation,
  useReplyQnaMutation,
} from '@/hooks/queries/useHouseholdQueries';
import type {
  KitchenTableMeal,
  KitchenTableMode,
  KitchenTableNoticeAck,
  KitchenTableRsvp,
} from '@/types/householdTypes';
import { ChefModePanel } from './kitchen-table/ChefModePanel';
import { KitchenTableModeMenu } from './kitchen-table/KitchenTableModeMenu';
import { NoticeModePanel, type NoticeUrgency } from './kitchen-table/NoticeModePanel';
import { QnaModePanel } from './kitchen-table/QnaModePanel';

export function KitchenTableCard() {
  const { activeHouseholdId } = useHousehold();
  const { userId: authUserId } = useAuth();
  const userId = authUserId || getCurrentUserId();

  const { data: kitchenTable, isError, refetch } = useKitchenTableQuery(activeHouseholdId);
  const broadcastMutation = useBroadcastKitchenTableMutation();
  const rsvpMutation = useToggleKitchenTableRsvpMutation();
  const ackNoticeMutation = useAcknowledgeNoticeMutation();
  const replyQnaMutation = useReplyQnaMutation();

  const [isExpanded, setIsExpanded] = useState(false);

  const [activeMode, setActiveMode] = useState<KitchenTableMode>('CHEF');
  const [dishName, setDishName] = useState('');
  const [servingTime, setServingTime] = useState('8:00 PM');
  const [extraPlates, setExtraPlates] = useState(2);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeUrgency, setNoticeUrgency] = useState<NoticeUrgency>('URGENT');
  const [questionText, setQuestionText] = useState('');
  const [qnaCategory, setQnaCategory] = useState('Borrow Item');
  const [replyInputText, setReplyInputText] = useState('');

  // Sync meal form inputs when server data loads without overriding the default CHEF mode.
  const [prevTable, setPrevTable] = useState(kitchenTable);
  if (kitchenTable && kitchenTable !== prevTable) {
    setPrevTable(kitchenTable);
    if (kitchenTable.meal?.dishName) setDishName(kitchenTable.meal.dishName);
    if (kitchenTable.meal?.servingTime) setServingTime(kitchenTable.meal.servingTime);
    if (typeof kitchenTable.meal?.extraPlates === 'number') {
      setExtraPlates(kitchenTable.meal.extraPlates);
    }
  }

  const activeMeal: KitchenTableMeal | null =
    kitchenTable?.meal || (kitchenTable?.dishName ? (kitchenTable as KitchenTableMeal) : null);
  const activeNotice = kitchenTable?.notice;
  const activeQna = kitchenTable?.qna;

  const attendingRsvps =
    activeMeal?.rsvps?.filter((rsvp: KitchenTableRsvp) => rsvp.attending) || [];
  const currentUserRsvp = activeMeal?.rsvps?.find(
    (rsvp: KitchenTableRsvp) => rsvp.userId === userId
  );
  const isAttending = currentUserRsvp ? currentUserRsvp.attending : false;
  const isChef = activeMeal?.chefId === userId;
  const noticeAcks = activeNotice?.acknowledgments || [];
  const isUserAcked = noticeAcks.some((a: KitchenTableNoticeAck) => a.userId === userId);
  const qnaReplies = activeQna?.replies || [];

  const handleChipClick = (chip: string) => {
    const cleanChip = chip.replace(/^\+\s*/, '');
    if (!dishName.trim()) {
      setDishName(cleanChip);
    } else if (!dishName.toLowerCase().includes(cleanChip.toLowerCase())) {
      setDishName(`${dishName} & ${cleanChip}`);
    }
  };

  const handleQnaChipClick = (chip: string) => {
    const clean = chip.replace(/^\+\s*/, '');
    setQnaCategory(clean);
    if (!questionText.trim()) setQuestionText(`${clean}: `);
  };

  const handleBroadcastChef = () => {
    if (!activeHouseholdId || !dishName.trim()) {
      toast.error('Please enter a dish name');
      return;
    }
    broadcastMutation.mutate({
      householdId: activeHouseholdId,
      dto: { mode: 'CHEF', payload: { dishName: dishName.trim(), servingTime, extraPlates } },
    });
  };

  const handleBroadcastNotice = () => {
    if (!activeHouseholdId || !noticeTitle.trim()) {
      toast.error('Please enter an announcement title');
      return;
    }
    broadcastMutation.mutate({
      householdId: activeHouseholdId,
      dto: { mode: 'NOTICE', payload: { title: noticeTitle.trim(), urgency: noticeUrgency } },
    });
  };

  const handleBroadcastQna = () => {
    if (!activeHouseholdId || !questionText.trim()) {
      toast.error('Please enter a question');
      return;
    }
    broadcastMutation.mutate({
      householdId: activeHouseholdId,
      dto: { mode: 'QNA', payload: { question: questionText.trim(), category: qnaCategory } },
    });
  };

  const handleToggleRsvp = () => {
    if (!activeHouseholdId) return;
    rsvpMutation.mutate({
      householdId: activeHouseholdId,
      dto: { attending: !isAttending, note: !isAttending ? 'Attending' : "Can't make it" },
    });
  };

  const handleAcknowledgeNotice = () => {
    if (!activeHouseholdId) return;
    ackNoticeMutation.mutate({ householdId: activeHouseholdId });
  };

  const handleSendReply = () => {
    if (!activeHouseholdId || !replyInputText.trim()) return;
    replyQnaMutation.mutate(
      { householdId: activeHouseholdId, text: replyInputText.trim() },
      { onSuccess: () => setReplyInputText('') }
    );
  };

  return (
    <Card
      id="kitchen-table-section"
      aria-label="Kitchen table and dinner plans"
      className="bg-card rounded-xl p-5 border border-border shadow-none space-y-3 relative scroll-mt-24 min-w-0"
    >
      <CardHeader className="p-0 flex flex-row items-center justify-between gap-2 space-y-0">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls="kitchen-table-panel"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="rm-press min-h-11 px-1 -ml-1 rounded-lg flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-w-0 flex-1"
        >
          <span className="flex items-center gap-2 min-w-0">
            <UtensilsCrossed className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <CardTitle>
              <h2 className="text-base font-semibold tracking-tight text-foreground font-display truncate">
                Kitchen Table
              </h2>
            </CardTitle>
          </span>
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground shrink-0">
            {!isExpanded && <span className="hidden sm:inline">View plan</span>}
            <ChevronDown
              className={`w-4 h-4 text-muted-foreground motion-safe:transition-transform motion-safe:duration-150 shrink-0 ${
                isExpanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {isExpanded && (
          <KitchenTableModeMenu activeMode={activeMode} onSelectMode={setActiveMode} />
        )}
      </CardHeader>

      {isExpanded && (
        <CardContent
          id="kitchen-table-panel"
          className="p-0 pt-3 border-t border-border/60 space-y-3"
        >
          {isError ? (
            <div role="alert" className="py-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-destructive">
                Could not load Kitchen Table updates.
              </p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="rm-press min-h-11 px-3 rounded-lg border border-border bg-surface-container text-xs font-semibold text-foreground hover:bg-surface-container-high cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {activeMode === 'CHEF' && (
                <ChefModePanel
                  dishName={dishName}
                  servingTime={servingTime}
                  extraPlates={extraPlates}
                  activeMeal={activeMeal}
                  attendingRsvps={attendingRsvps}
                  isChef={isChef}
                  isAttending={isAttending}
                  isBroadcasting={broadcastMutation.isPending}
                  isRsvpPending={rsvpMutation.isPending}
                  onDishNameChange={setDishName}
                  onServingTimeChange={setServingTime}
                  onExtraPlatesChange={setExtraPlates}
                  onChipClick={handleChipClick}
                  onBroadcast={handleBroadcastChef}
                  onToggleRsvp={handleToggleRsvp}
                />
              )}

              {activeMode === 'NOTICE' && (
                <NoticeModePanel
                  noticeTitle={noticeTitle}
                  noticeUrgency={noticeUrgency}
                  activeNotice={activeNotice}
                  ackCount={noticeAcks.length}
                  isUserAcked={isUserAcked}
                  isBroadcasting={broadcastMutation.isPending}
                  isAckPending={ackNoticeMutation.isPending}
                  onNoticeTitleChange={setNoticeTitle}
                  onUrgencyChange={setNoticeUrgency}
                  onBroadcast={handleBroadcastNotice}
                  onAcknowledge={handleAcknowledgeNotice}
                />
              )}

              {activeMode === 'QNA' && (
                <QnaModePanel
                  questionText={questionText}
                  qnaCategory={qnaCategory}
                  replyInputText={replyInputText}
                  activeQna={activeQna}
                  qnaReplies={qnaReplies}
                  isBroadcasting={broadcastMutation.isPending}
                  isReplyPending={replyQnaMutation.isPending}
                  onQuestionTextChange={setQuestionText}
                  onReplyInputChange={setReplyInputText}
                  onChipClick={handleQnaChipClick}
                  onBroadcast={handleBroadcastQna}
                  onSendReply={handleSendReply}
                />
              )}
            </>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export default KitchenTableCard;
