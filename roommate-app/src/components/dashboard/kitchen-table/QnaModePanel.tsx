import { Loader2, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { KitchenTableQna, KitchenTableQnaReply } from '@/types/householdTypes';

const QUICK_QNA_CHIPS = ['+ Borrow Item', '+ Lost & Found', '+ Quick Poll', '+ Weekend Plans'];

interface QnaModePanelProps {
  questionText: string;
  qnaCategory: string;
  replyInputText: string;
  activeQna?: KitchenTableQna | null;
  qnaReplies: KitchenTableQnaReply[];
  isBroadcasting: boolean;
  isReplyPending: boolean;
  onQuestionTextChange: (value: string) => void;
  onReplyInputChange: (value: string) => void;
  onChipClick: (chip: string) => void;
  onBroadcast: () => void;
  onSendReply: () => void;
}

export function QnaModePanel({
  questionText,
  qnaCategory,
  replyInputText,
  activeQna,
  qnaReplies,
  isBroadcasting,
  isReplyPending,
  onQuestionTextChange,
  onReplyInputChange,
  onChipClick,
  onBroadcast,
  onSendReply,
}: Readonly<QnaModePanelProps>) {
  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-surface-container border border-border space-y-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground font-mono flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-sky-500" />
          Flatmate Forum
        </span>
        <span className="text-xs font-mono font-bold text-sky-600 dark:text-sky-400">
          {qnaCategory}
        </span>
      </div>

      <Input
        type="text"
        value={questionText}
        onChange={(e) => onQuestionTextChange(e.target.value)}
        placeholder="e.g. Anyone have a spare HDMI cable I can borrow?..."
        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-card border-border text-foreground font-semibold text-sm placeholder:text-muted-foreground/50 shadow-xs"
      />

      <div className="flex items-center gap-1.5 flex-wrap">
        {QUICK_QNA_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onChipClick(chip)}
            className="min-h-[36px] text-xs font-medium px-3 py-1.5 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/60 transition-colors cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      <Button
        type="button"
        onClick={onBroadcast}
        disabled={isBroadcasting || !questionText.trim()}
        className="w-full min-h-[44px] py-2.5 h-auto rounded-xl font-bold text-xs sm:text-sm tracking-wide uppercase transition-all active:scale-[0.99] cursor-pointer shadow-xs bg-sky-600 text-white hover:bg-sky-700 border-b-2 border-sky-800 flex items-center justify-center gap-2"
      >
        {isBroadcasting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Posting Question...</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4" />
            <span>Save & Broadcast Question</span>
          </>
        )}
      </Button>

      {activeQna && (
        <div className="pt-3 border-t border-border/60 space-y-2.5">
          <div>
            <p className="text-xs font-semibold text-foreground">
              Active Question: {activeQna.question}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Asked by {activeQna.authorName} · {qnaReplies.length} replies
            </p>
          </div>

          {qnaReplies.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {qnaReplies.map((rep) => (
                <div
                  key={rep.replyId}
                  className="p-2 bg-card rounded-lg border border-border text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
                    <span>{rep.userName}</span>
                    <span>
                      {new Date(rep.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-foreground text-xs">{rep.text}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <Input
              type="text"
              value={replyInputText}
              onChange={(e) => onReplyInputChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSendReply()}
              placeholder="Write a quick answer..."
              className="flex-1 min-h-[44px] px-3 py-1.5 rounded-xl bg-card border-border text-xs text-foreground"
            />
            <Button
              type="button"
              onClick={onSendReply}
              disabled={isReplyPending || !replyInputText.trim()}
              className="min-h-[44px] px-3 h-auto rounded-xl text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700"
            >
              Reply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
