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

  const handleCopyPasskey = async () => {
    if (!inviteCode) {
      toast.info('Passkey is not available yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      toast.success('Household passkey copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy passkey automatically.');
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
      aria-label="Household Identity & Fast Actions"
      className="@container w-full bg-card rounded-2xl p-5 sm:p-6 shadow-xs border-border flex flex-col gap-4"
    >
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Household passkey copied to clipboard' : ''}
      </span>
      <CardContent className="p-0 flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-4">
        {/* Household Meta Group */}
        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border-primary/25 font-mono text-[10px] font-bold uppercase tracking-wider tabular-nums"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-primary motion-safe:animate-pulse"
                aria-hidden="true"
              />
              {cycleText}
            </Badge>
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-foreground border-border font-mono text-[10px] font-bold uppercase tracking-wider tabular-nums"
            >
              {displayMembers.length} Active{' '}
              {displayMembers.length === 1 ? 'Flatmate' : 'Flatmates'}
            </Badge>
          </div>

          <h1 className="font-bold text-2xl sm:text-3xl text-foreground font-display tracking-tight leading-tight break-words">
            {household.name}
            {unitText ? ` ${unitText}` : ''} — Household Hub
          </h1>

          <div className="flex flex-wrap items-center gap-y-1 gap-x-2.5 text-xs text-muted-foreground font-mono tabular-nums">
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
            <span className="text-primary font-bold">{rolloverText}</span>
          </div>
        </div>

        {/* Fast Actions & Passkey Pill */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          {inviteCode && (
            <div className="flex items-center bg-surface-container pl-3.5 pr-1 py-1 min-h-[44px] rounded-full gap-2 border border-border/80 shadow-xs">
              <div className="flex flex-col">
                <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase leading-none">
                  Passkey
                </span>
                <span className="font-mono font-bold text-xs text-foreground tracking-wider mt-0.5 select-all">
                  {inviteCode}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleCopyPasskey}
                aria-label={copied ? 'Passkey copied' : 'Copy household passkey'}
                className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-full bg-surface-container-high hover:bg-surface-container-highest text-foreground flex items-center justify-center transition-colors cursor-pointer p-0 motion-safe:active:scale-95"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          )}

          <Button
            type="button"
            onClick={onOpenInvite}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 min-h-[44px] h-auto rounded-full font-bold text-xs shadow-xs hover:bg-primary/90 motion-safe:active:scale-95 transition-all cursor-pointer border-b-2 border-primary-fixed-dim"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Scan to Join</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onOpenSettings}
            aria-label="Open space settings"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-surface-container hover:bg-surface-container-high text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors border-border cursor-pointer motion-safe:active:scale-95 shadow-xs"
            title="Space Settings"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default CurrentSpaceHeroCard;
