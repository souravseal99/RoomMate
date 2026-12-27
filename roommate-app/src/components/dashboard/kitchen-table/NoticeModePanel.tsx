import { Loader2, Megaphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { KitchenTableNotice } from '@/types/householdTypes';

export type NoticeUrgency = 'URGENT' | 'MAINTENANCE' | 'GENERAL' | 'SOCIAL';

const NOTICE_URGENCIES: Array<{ id: NoticeUrgency; label: string }> = [
  { id: 'URGENT', label: 'Urgent' },
  { id: 'MAINTENANCE', label: 'Maintenance' },
  { id: 'GENERAL', label: 'Info' },
  { id: 'SOCIAL', label: 'Social' },
];

interface NoticeModePanelProps {
  noticeTitle: string;
  noticeUrgency: NoticeUrgency;
  activeNotice?: KitchenTableNotice | null;
  ackCount: number;
  isUserAcked: boolean;
  isBroadcasting: boolean;
  isAckPending: boolean;
  onNoticeTitleChange: (value: string) => void;
  onUrgencyChange: (value: NoticeUrgency) => void;
  onBroadcast: () => void;
  onAcknowledge: () => void;
}

export function NoticeModePanel({
  noticeTitle,
  noticeUrgency,
  activeNotice,
  ackCount,
  isUserAcked,
  isBroadcasting,
  isAckPending,
  onNoticeTitleChange,
  onUrgencyChange,
  onBroadcast,
  onAcknowledge,
}: Readonly<NoticeModePanelProps>) {
  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-surface-container border border-border space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground font-mono flex items-center gap-1.5">
          <Megaphone className="w-3.5 h-3.5 text-amber-500" />
          House Bulletin
        </span>
        <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
          Priority Notice
        </span>
      </div>

      <Input
        type="text"
        value={noticeTitle}
        onChange={(e) => onNoticeTitleChange(e.target.value)}
        placeholder="e.g. Landlord AC Inspection today at 2:00 PM..."
        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-card border-border text-foreground font-semibold text-sm placeholder:text-muted-foreground/50 shadow-xs"
      />

      <div className="space-y-1.5">
        <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground font-mono block">
          Notice Category
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {NOTICE_URGENCIES.map((urg) => {
            const isSelected = noticeUrgency === urg.id;
            return (
              <button
                key={urg.id}
                type="button"
                onClick={() => onUrgencyChange(urg.id)}
                className={`min-h-[38px] py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                  isSelected
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40 shadow-xs'
                    : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{urg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Button
        type="button"
        onClick={onBroadcast}
        disabled={isBroadcasting || !noticeTitle.trim()}
        className="w-full min-h-[44px] py-2.5 h-auto rounded-xl font-bold text-xs sm:text-sm tracking-wide uppercase transition-all active:scale-[0.99] cursor-pointer shadow-xs bg-amber-600 text-white hover:bg-amber-700 border-b-2 border-amber-800 flex items-center justify-center gap-2"
      >
        {isBroadcasting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Broadcasting Notice...</span>
          </>
        ) : (
          <>
            <Megaphone className="w-4 h-4" />
            <span>Save & Broadcast House Notice</span>
          </>
        )}
      </Button>

      {activeNotice && (
        <div className="pt-3 border-t border-border/60 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-foreground">Active: {activeNotice.title}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Posted by {activeNotice.authorName} · {ackCount} acknowledged
              </p>
            </div>
            {!isUserAcked && (
              <Button
                type="button"
                onClick={onAcknowledge}
                disabled={isAckPending}
                className="min-h-[36px] h-8 text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-700 dark:text-amber-300 border border-amber-500/30"
              >
                {isAckPending ? 'Marking...' : 'Mark as Seen'}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
