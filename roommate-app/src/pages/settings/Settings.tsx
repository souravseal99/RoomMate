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

type SettingsTab = 'all' | 'payments' | 'appearance' | 'house';

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'all', label: 'All Settings' },
  { id: 'payments', label: 'Payments & Units' },
  { id: 'appearance', label: 'Appearance & Alerts' },
  { id: 'house', label: 'Charter & Data' },
];

export default function Settings() {
  const queryClient = useQueryClient();
  const { themeName, setTheme, availableThemes } = useTheme();
  const { activeHousehold } = useHousehold();
  const activeHouseholdId = activeHousehold?.householdId || '';
  const householdName = activeHousehold?.name || 'Household';

  const [activeTab, setActiveTab] = useState<SettingsTab>('all');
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

  const showPayments = activeTab === 'all' || activeTab === 'payments';
  const showAppearance = activeTab === 'all' || activeTab === 'appearance';
  const showHouse = activeTab === 'all' || activeTab === 'house';
  const isFiltered = activeTab !== 'all';

  return (
    <div className="w-full max-w-[1220px] mx-auto space-y-6 pb-28 motion-safe:animate-in motion-safe:fade-in duration-300">
      <section className="pb-4 border-b border-border flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display font-semibold text-2xl sm:text-3xl text-foreground tracking-tight">
              Settings
            </h1>
            <Badge
              variant="outline"
              className="bg-surface-container text-muted-foreground border-border text-xs font-medium px-2.5 py-0.5 rounded-full"
            >
              v2.0.0
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Themes, notifications, currency, and backups for {householdName}.
          </p>
        </div>

        <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
          <span>Active: {householdName}</span>
        </span>
      </section>

      <div
        role="tablist"
        aria-label="Settings categories"
        className="flex flex-wrap items-center gap-2"
      >
        {SETTINGS_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 px-4 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card text-muted-foreground border-border hover:bg-surface-container hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`${isFiltered ? 'lg:col-span-8' : 'lg:col-span-7'} min-w-0 flex flex-col gap-6`}
        >
          {showPayments && <HouseholdPaymentDirectory />}
          {showAppearance && (
            <>
              <AppearanceThemeCard
                themeName={themeName}
                availableThemes={availableThemes}
                onSelectTheme={setTheme}
              />
              <NotificationPreferencesCard
                notifications={preferences.notifications}
                onToggle={handleToggleNotification}
              />
            </>
          )}

          {showHouse && (
            <Card className="rounded-xl p-5 bg-card border border-border shadow-none gap-4">
              <div className="flex items-center gap-2.5 border-b border-border pb-3">
                <span className="w-8 h-8 rounded-lg bg-surface-container text-primary flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-semibold text-base text-foreground">House charter</h2>
                  <p className="text-xs text-muted-foreground">
                    Shared standards for {householdName}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-border text-xs text-muted-foreground leading-relaxed">
                {HOUSE_CHARTER.map((rule) => (
                  <div key={rule.title} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <p className="font-semibold text-foreground">{rule.title}</p>
                    <p>{rule.description}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {(showPayments || showHouse) && (
          <div
            className={`${isFiltered ? 'lg:col-span-8' : 'lg:col-span-5'} min-w-0 flex flex-col gap-6`}
          >
            {showPayments && (
              <>
                <LocalizationSettingsCard
                  currency={preferences.currency}
                  dateFormat={preferences.dateFormat}
                  measurementUnit={preferences.measurementUnit}
                  onUpdate={handleUpdatePreference}
                />

                <Card className="rounded-xl p-5 bg-card border border-border shadow-none space-y-4">
                  <div className="space-y-1 border-b border-border pb-3">
                    <h2 className="font-semibold text-base text-foreground">Payment handles</h2>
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
                          className="min-h-11 bg-surface-container-low border-input"
                          maxLength={100}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={handleSavePaymentHandles}
                      className="min-h-11 rounded-xl"
                    >
                      Save Payment Handles
                    </Button>
                  </div>
                </Card>
              </>
            )}

            {showHouse && (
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}
