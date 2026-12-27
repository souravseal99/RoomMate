import { useState, useEffect } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTheme } from '@/contexts/ThemeContext';
import useHousehold from '@/hooks/useHousehold';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  getSavedPreferences,
  savePreferencesLocally,
  exportHouseholdLedger,
  checkHealthLatency,
  type UserPreferences,
} from '@/api/settingsApi';
import { HOUSE_CHARTER } from '@/utils/houseCharter';
import HouseholdPaymentDirectory from '@/components/settings/HouseholdPaymentDirectory';
import { AppearanceThemeCard } from '@/components/settings/AppearanceThemeCard';
import { NotificationPreferencesCard } from '@/components/settings/NotificationPreferencesCard';
import { LocalizationSettingsCard } from '@/components/settings/LocalizationSettingsCard';
import { DataDiagnosticsCard } from '@/components/settings/DataDiagnosticsCard';

export default function Settings() {
  const queryClient = useQueryClient();
  const { themeName, setTheme, availableThemes } = useTheme();
  const { activeHousehold } = useHousehold();
  const activeHouseholdId = activeHousehold?.householdId || '';
  const householdName = activeHousehold?.name || 'Household';

  const [preferences, setPreferences] = useState<UserPreferences>(() => getSavedPreferences());
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{ status: string; latencyMs: number } | null>(
    null
  );
  const [isCheckingPing, setIsCheckingPing] = useState(false);

  useEffect(() => {
    setPreferences((prev) => {
      const updated = { ...prev, theme: themeName };
      savePreferencesLocally(updated);
      return updated;
    });
  }, [themeName]);

  const handlePaymentHandleChange = (
    key: keyof NonNullable<UserPreferences['paymentHandles']>,
    value: string
  ) => {
    setPreferences((prev) => ({
      ...prev,
      paymentHandles: { ...prev.paymentHandles, [key]: value },
    }));
  };

  const handleSavePaymentHandles = () => {
    const paymentHandles = Object.fromEntries(
      Object.entries(preferences.paymentHandles || {})
        .map(([key, value]) => [key, value?.trim()])
        .filter(([, value]) => Boolean(value))
    ) as UserPreferences['paymentHandles'];
    const updated = { ...preferences, paymentHandles };
    setPreferences(updated);
    savePreferencesLocally(updated);
    toast.success('Payment handles saved locally on this device');
  };

  const handleUpdatePreference = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    setPreferences((prev) => {
      const updated = { ...prev, [key]: value };
      savePreferencesLocally(updated);
      return updated;
    });
    toast.success('Preference saved');
  };

  const handleToggleNotification = (key: keyof UserPreferences['notifications']) => {
    setPreferences((prev) => {
      const updated = {
        ...prev,
        notifications: { ...prev.notifications, [key]: !prev.notifications[key] },
      };
      savePreferencesLocally(updated);
      return updated;
    });
    toast.success('Notification settings updated');
  };

  const handleExport = async (format: 'csv' | 'json') => {
    if (!activeHouseholdId) {
      toast.error('Please select an active household first');
      return;
    }

    if (format === 'csv') setIsExportingCsv(true);
    else setIsExportingJson(true);

    try {
      await exportHouseholdLedger(activeHouseholdId, format, householdName);
      toast.success(`Household records downloaded as ${format.toUpperCase()}`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}`);
    } finally {
      if (format === 'csv') setIsExportingCsv(false);
      else setIsExportingJson(false);
    }
  };

  const handleCheckPing = async () => {
    setIsCheckingPing(true);
    try {
      const res = await checkHealthLatency();
      setHealthStatus(res);
      toast.info(`API Response Latency: ${res.latencyMs}ms (${res.status})`);
    } catch {
      toast.error('Failed to ping server');
    } finally {
      setIsCheckingPing(false);
    }
  };

  const handleClearCache = () => {
    queryClient.clear();
    toast.success('Query cache cleared. Refreshing app...');
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };

  return (
    <div className="w-full max-w-[1360px] mx-auto space-y-6 pb-28 motion-safe:animate-in motion-safe:fade-in duration-300">
      <Card className="rounded-3xl p-6 sm:p-8 bg-card border-border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-black text-2xl sm:text-3xl text-foreground tracking-tight">
              Settings &amp; Preferences
            </h1>
            <Badge
              variant="outline"
              className="bg-primary/10 text-primary border-primary/20 text-xs font-bold px-2.5 py-0.5 rounded-full"
            >
              Workspace v2.0.0
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">
            Customize visual themes, notification routing, financial currency, and ledger backups
            for {householdName}.
          </p>
        </div>

        <Badge
          variant="secondary"
          className="px-3 py-1.5 rounded-xl bg-surface-container text-foreground text-xs font-bold border border-border/60 shrink-0 flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Active Space: {householdName}</span>
        </Badge>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 min-w-0 flex flex-col gap-6">
          <HouseholdPaymentDirectory />
          <AppearanceThemeCard
            themeName={themeName}
            availableThemes={availableThemes}
            onSelectTheme={setTheme}
          />
          <NotificationPreferencesCard
            notifications={preferences.notifications}
            onToggle={handleToggleNotification}
          />

          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs gap-4">
            <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
              <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 stroke-[2.2]" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-foreground">
                  House Charter &amp; Etiquette Guidelines
                </h2>
                <p className="text-xs text-muted-foreground">
                  Shared standards for frictionless co-living in {householdName}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground leading-relaxed pt-1">
              {HOUSE_CHARTER.map((rule) => (
                <div
                  key={rule.title}
                  className="p-3 rounded-xl bg-surface-container-low border border-border/50 space-y-1"
                >
                  <p className="font-bold text-foreground">{rule.title}</p>
                  <p>{rule.description}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5 min-w-0 flex flex-col gap-6">
          <LocalizationSettingsCard
            currency={preferences.currency}
            dateFormat={preferences.dateFormat}
            measurementUnit={preferences.measurementUnit}
            onUpdate={handleUpdatePreference}
          />

          <Card className="rounded-3xl p-6 bg-card border-border shadow-xs space-y-4">
            <div className="space-y-1 border-b border-border/50 pb-3">
              <h2 className="font-display font-bold text-base text-foreground">Payment Handles</h2>
              <p className="text-xs text-muted-foreground">
                Save your UPI ID or PayPal.Me username on this device for quick payment links.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ['upiId', 'UPI ID', 'name@bank'],
                  ['paypalUsername', 'PayPal.Me username', 'username'],
                ] as const
              ).map(([key, label, placeholder]) => (
                <div className="space-y-1.5" key={key}>
                  <Label htmlFor={key} className="text-xs font-semibold">
                    {label}
                  </Label>
                  <Input
                    id={key}
                    value={preferences.paymentHandles?.[key] || ''}
                    placeholder={placeholder}
                    onChange={(event) => handlePaymentHandleChange(key, event.target.value)}
                    className="bg-surface-container-low border-input"
                    maxLength={100}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button type="button" onClick={handleSavePaymentHandles}>
                Save Payment Handles
              </Button>
            </div>
          </Card>

          <DataDiagnosticsCard
            householdName={householdName}
            activeHouseholdId={activeHouseholdId}
            isExportingCsv={isExportingCsv}
            isExportingJson={isExportingJson}
            isCheckingPing={isCheckingPing}
            healthStatus={healthStatus}
            onExport={handleExport}
            onCheckPing={handleCheckPing}
            onClearCache={handleClearCache}
          />
        </div>
      </div>
    </div>
  );
}
