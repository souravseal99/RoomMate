import { Zap, QrCode, LogOut, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import useHousehold from '@/hooks/useHousehold';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { HouseholdTabId } from './HouseholdTabBar';

interface HouseholdFooterDockProps {
  onSelectTab: (tab: HouseholdTabId) => void;
}

export function HouseholdFooterDock({ onSelectTab }: HouseholdFooterDockProps) {
  const { activeHousehold } = useHousehold();
  const [copied, setCopied] = useState(false);

  const inviteCode = activeHousehold?.inviteCode?.trim() || '';

  const handleCopy = async () => {
    if (!inviteCode) {
      toast.info('Passkey is not available yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      toast.success('Household passkey copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy passkey automatically.');
    }
  };

  const wifiName = activeHousehold?.settings?.wifiSsid?.trim();
  const wifiPass = activeHousehold?.settings?.wifiPassword?.trim();
  const trashNight = activeHousehold?.settings?.trashDay?.trim();

  const handleCopyWifi = async () => {
    if (!wifiName) {
      toast.info('Wi-Fi is not configured for this household yet.');
      return;
    }
    try {
      if (wifiPass) {
        await navigator.clipboard.writeText(wifiPass);
        toast.success(`Copied Wi-Fi password for "${wifiName}"!`);
      } else {
        await navigator.clipboard.writeText(wifiName);
        toast.success(`Copied Wi-Fi network name: "${wifiName}"`);
      }
    } catch {
      toast.error('Unable to copy Wi-Fi details.');
    }
  };

  return (
    <Card
      aria-label="Quick Contextual Disclosure Dock"
      className="w-full bg-card rounded-2xl p-4 shadow-xs border-border"
    >
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Household passkey copied to clipboard' : ''}
      </span>
      <CardContent className="p-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
            </div>
            <span className="font-semibold text-xs text-foreground font-display">
              Quick Passkey Dock:
            </span>
            {inviteCode ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopy}
                aria-label={copied ? 'Passkey copied' : `Copy passkey ${inviteCode}`}
                className="px-3 py-1.5 min-h-[44px] h-auto rounded-lg bg-surface-container font-mono text-foreground font-bold text-xs flex items-center gap-1.5 hover:bg-surface-container-high transition-colors cursor-pointer border-border/60 motion-safe:active:scale-95"
                title="Click to copy passkey"
              >
                <span>{inviteCode}</span>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                )}
              </Button>
            ) : (
              <span className="text-xs font-mono text-muted-foreground">Not set</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground font-mono">
            <span className="hidden sm:inline" aria-hidden="true">
              •
            </span>
            <button
              type="button"
              onClick={handleCopyWifi}
              className="min-h-[36px] px-2 py-1 rounded-lg hover:bg-surface-container hover:text-foreground transition-colors cursor-pointer underline-offset-2 hover:underline text-left"
              title={
                wifiName
                  ? wifiPass
                    ? 'Click to copy Wi-Fi password'
                    : 'Click to copy Wi-Fi network name'
                  : 'Wi-Fi not configured'
              }
            >
              WiFi: {wifiName ? `${wifiName}${wifiPass ? ' (Password saved)' : ''}` : 'Not set'}
            </button>
            <span aria-hidden="true">•</span>
            <span>Trash Night: {trashNight ? `${trashNight} 8 PM` : 'Not scheduled'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onSelectTab('tab-invites')}
            className="px-3.5 py-1.5 min-h-[44px] h-auto rounded-full bg-surface-container hover:bg-surface-container-high text-foreground font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer border-border/80 motion-safe:active:scale-95"
          >
            <QrCode className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>Instant QR</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => onSelectTab('tab-offboarding')}
            className="px-3.5 py-1.5 min-h-[44px] h-auto rounded-full bg-surface-container hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-foreground font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer border-border/80 motion-safe:active:scale-95"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Departure</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default HouseholdFooterDock;
