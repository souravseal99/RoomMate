import { useState } from 'react';
import { Calendar, Copy, Check, QrCode, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { HouseholdResponse, HouseholdMember } from '@/types/householdTypes';

interface CurrentSpaceHeroCardProps {
  household: HouseholdResponse;
  members: HouseholdMember[];
  onOpenInvite: () => void;
  onOpenSettings: () => void;
}

export function CurrentSpaceHeroCard({
  household,
  members,
  onOpenInvite,
  onOpenSettings,
}: CurrentSpaceHeroCardProps) {
  const [copied, setCopied] = useState(false);
  const [nowMs] = useState(() => Date.now());

  const displayMembers = members.length > 0 ? members : household.members || [];
  const inviteCode = household.inviteCode?.trim() || '';

  const parsedCreatedAt = household.createdAt ? new Date(household.createdAt) : null;
  const hasValidCreatedAt = Boolean(parsedCreatedAt && !Number.isNaN(parsedCreatedAt.getTime()));

  // Dynamic tenure calculation
  const tenureDays = hasValidCreatedAt
    ? Math.max(1, Math.floor((nowMs - parsedCreatedAt!.getTime()) / 86400000))
    : null;

  const createdDate = hasValidCreatedAt
    ? parsedCreatedAt!.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const handleCopyInviteCode = async () => {
    if (!inviteCode) {
      toast.info('Invite code is not available yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      toast.success('Invite code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy invite code automatically.');
    }
  };

  // Dynamic billing cycle & rollover calculation
  const billingDay = household.settings?.billingCycleDay ?? 1;
  const now = new Date(nowMs);
  const currentMonthName = now.toLocaleString('en-US', { month: 'short' });
  const currentMonthNumber = String(now.getMonth() + 1).padStart(2, '0');
  const cycleText = `Cycle ${currentMonthNumber} / ${currentMonthName}`;

  const nextRolloverDate = new Date(
    now.getFullYear(),
    now.getMonth() + (now.getDate() >= billingDay ? 1 : 0),
    billingDay
  );
  const daysUntilRollover = Math.max(
    1,
    Math.ceil((nextRolloverDate.getTime() - now.getTime()) / 86400000)
  );
  const rolloverText = `Rollover in ${daysUntilRollover} ${daysUntilRollover === 1 ? 'day' : 'days'}`;
  const unitText = household.settings?.unitOrApt ? `• ${household.settings.unitOrApt}` : '';

  return (
    <Card
      aria-label="Household identity and quick actions"
      className="@container w-full bg-card rounded-xl p-5 shadow-none border border-border flex flex-col gap-4"
    >
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Invite code copied to clipboard' : ''}
      </span>
      <CardContent className="p-0 flex flex-col gap-4">
        {/* Household Meta Group */}
        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border-primary/25 text-xs font-medium tabular-nums"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-primary motion-safe:animate-pulse"
                aria-hidden="true"
              />
              {cycleText}
            </Badge>
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-foreground border-border text-xs font-medium tabular-nums"
            >
              {displayMembers.length} {displayMembers.length === 1 ? 'Flatmate' : 'Flatmates'}
            </Badge>
          </div>

          <h1 className="font-semibold text-2xl text-foreground font-display tracking-tight leading-tight break-words">
            {household.name}
            {unitText ? ` ${unitText}` : ''}
          </h1>

          <div className="flex flex-wrap items-center gap-y-1 gap-x-2.5 text-xs text-muted-foreground tabular-nums">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
              {tenureDays !== null
                ? `Living together ${tenureDays} ${tenureDays === 1 ? 'day' : 'days'}`
                : 'Active shared space'}
            </span>
            {createdDate && (
              <>
                <span aria-hidden="true">•</span>
                <span>Created {createdDate}</span>
              </>
            )}
            <span aria-hidden="true">•</span>
            <span className="text-primary font-semibold">{rolloverText}</span>
          </div>
        </div>

        {/* Fast Actions & Invite Code Pill */}
        <div className="flex flex-col gap-2.5 pt-3 border-t border-border/60">
          {inviteCode && (
            <div className="flex items-center justify-between bg-surface-container pl-3.5 pr-1 py-1 min-h-11 rounded-lg gap-2 border border-border">
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-muted-foreground leading-none">
                  Invite code
                </span>
                <span className="font-mono font-semibold text-xs text-foreground tracking-wider mt-0.5 select-all truncate">
                  {inviteCode}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleCopyInviteCode}
                aria-label={copied ? 'Invite code copied' : 'Copy invite code'}
                className="w-11 h-11 min-w-11 min-h-11 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-foreground flex items-center justify-center transition-colors cursor-pointer p-0 shrink-0"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                )}
              </Button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={onOpenInvite}
              className="rm-press flex-1 inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2 min-h-11 h-auto rounded-lg font-semibold text-sm shadow-none hover:opacity-90 transition-opacity cursor-pointer"
            >
              <QrCode className="w-4 h-4" aria-hidden="true" />
              <span>Invite</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onOpenSettings}
              aria-label="Open space settings"
              className="rm-press w-11 h-11 min-h-11 min-w-11 rounded-lg bg-surface-container hover:bg-surface-container-high text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors border-border cursor-pointer shadow-none shrink-0"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default CurrentSpaceHeroCard;
