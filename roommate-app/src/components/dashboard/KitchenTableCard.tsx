import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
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

  const { data: kitchenTable } = useKitchenTableQuery(activeHouseholdId);
  const broadcastMutation = useBroadcastKitchenTableMutation();
  const rsvpMutation = useToggleKitchenTableRsvpMutation();
  const ackNoticeMutation = useAcknowledgeNoticeMutation();
  const replyQnaMutation = useReplyQnaMutation();

  const [activeMode, setActiveMode] = useState<KitchenTableMode>('CHEF');
  const [dishName, setDishName] = useState('');
  const [servingTime, setServingTime] = useState('8:00 PM');
  const [extraPlates, setExtraPlates] = useState(2);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeUrgency, setNoticeUrgency] = useState<NoticeUrgency>('URGENT');
  const [questionText, setQuestionText] = useState('');
  const [qnaCategory, setQnaCategory] = useState('Borrow Item');
  const [replyInputText, setReplyInputText] = useState('');

  // Sync form inputs when server data loads without an extra effect cycle.
  const [prevTable, setPrevTable] = useState(kitchenTable);
  if (kitchenTable && kitchenTable !== prevTable) {
    setPrevTable(kitchenTable);
    if (kitchenTable.activeMode) setActiveMode(kitchenTable.activeMode);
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
      aria-label="Commons & Kitchen Table Coordination"
      className="bg-card rounded-2xl p-5 sm:p-6 border border-border shadow-xs space-y-3.5 select-none relative scroll-mt-24"
    >
      <CardHeader className="p-0 flex flex-row items-center justify-between border-b border-border/60 pb-3 space-y-0 relative">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
            <UtensilsCrossed className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </div>
          <CardTitle>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground font-display truncate">
              Kitchen Table
            </h2>
          </CardTitle>
        </div>

        <KitchenTableModeMenu activeMode={activeMode} onSelectMode={setActiveMode} />
      </CardHeader>

      <CardContent className="p-0 space-y-3">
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
      </CardContent>
    </Card>
  );
}

export default KitchenTableCard;
