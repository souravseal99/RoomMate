import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { OnboardingDraft } from './onboardingSteps';

interface UserDetailsStepProps {
  draft: OnboardingDraft;
  onChange: <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => void;
}

const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'CAD', label: 'CAD (C$) — Canadian Dollar' },
  { code: 'AUD', label: 'AUD (A$) — Australian Dollar' },
];

export function UserDetailsStep({ draft, onChange }: Readonly<UserDetailsStepProps>) {
  const { t, i18n } = useTranslation(['common', 'onboarding']);

  const handleLanguageChange = (lng: string) => {
    onChange('language', lng);
    void i18n.changeLanguage(lng);
  };

  const toggleNotif = (key: keyof Omit<OnboardingDraft['notifications'], 'frequency'>) => {
    onChange('notifications', {
      ...draft.notifications,
      [key]: !draft.notifications[key],
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">
            {t('onboarding:userDetails.language')}
          </Label>
          <Select value={draft.language} onValueChange={handleLanguageChange}>
            <SelectTrigger className="w-full min-h-[44px] rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border rounded-xl">
              <SelectItem value="en">{t('common:languages.en')}</SelectItem>
              <SelectItem value="hi">{t('common:languages.hi')}</SelectItem>
              <SelectItem value="es">{t('common:languages.es')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">
            {t('onboarding:userDetails.currency')}
          </Label>
          <Select value={draft.currency} onValueChange={(val) => onChange('currency', val)}>
            <SelectTrigger className="w-full min-h-[44px] rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border rounded-xl">
              {CURRENCY_OPTIONS.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">
            {t('onboarding:userDetails.dateFormat')}
          </Label>
          <Select value={draft.dateFormat} onValueChange={(val) => onChange('dateFormat', val)}>
            <SelectTrigger className="w-full min-h-[44px] rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border rounded-xl">
              <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
              <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">
            {t('onboarding:userDetails.measurementUnit')}
          </Label>
          <Select
            value={draft.measurementUnit}
            onValueChange={(val) => onChange('measurementUnit', val)}
          >
            <SelectTrigger className="w-full min-h-[44px] rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border rounded-xl">
              <SelectItem value="Metric">Metric (kg, L, pack)</SelectItem>
              <SelectItem value="Imperial">Imperial (lbs, gal, oz)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2.5 pt-2">
        <Label className="text-xs font-bold text-foreground">
          {t('onboarding:userDetails.notifications')}
        </Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(
            [
              ['choreAssigned', 'onboarding:userDetails.notifChoreAssigned'],
              ['choreDue', 'onboarding:userDetails.notifChoreDue'],
              ['expenseAdded', 'onboarding:userDetails.notifExpenseAdded'],
              ['settlementConfirmed', 'onboarding:userDetails.notifSettlementConfirmed'],
              ['lowStockAlerts', 'onboarding:userDetails.notifLowStock'],
            ] as const
          ).map(([key, labelKey]) => (
            <label
              key={key}
              className="flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-low border border-border/60 cursor-pointer select-none"
            >
              <Checkbox checked={draft.notifications[key]} onChange={() => toggleNotif(key)} />
              <span className="text-xs font-medium text-foreground">{t(labelKey)}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
