import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { OnboardingDraft } from './onboardingSteps';

interface HouseholdEssentialsStepProps {
  draft: OnboardingDraft;
  onChange: <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => void;
}

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export function HouseholdEssentialsStep({
  draft,
  onChange,
}: Readonly<HouseholdEssentialsStepProps>) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="onb-wifi-ssid" className="text-xs font-bold text-foreground">
            {t('householdEssentials.wifiSsid')}
          </Label>
          <Input
            id="onb-wifi-ssid"
            value={draft.wifiSsid}
            onChange={(e) => onChange('wifiSsid', e.target.value)}
            placeholder={t('householdEssentials.wifiSsidPlaceholder')}
            className="h-11 rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="onb-wifi-pass" className="text-xs font-bold text-foreground">
            {t('householdEssentials.wifiPassword')}
          </Label>
          <Input
            id="onb-wifi-pass"
            value={draft.wifiPassword}
            onChange={(e) => onChange('wifiPassword', e.target.value)}
            placeholder={t('householdEssentials.wifiPasswordPlaceholder')}
            className="h-11 rounded-xl"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-foreground">
          {t('householdEssentials.trashDay')}
        </Label>
        <Select
          value={draft.trashDay}
          onValueChange={(val) => onChange('trashDay', val as OnboardingDraft['trashDay'])}
        >
          <SelectTrigger className="w-full min-h-[44px] rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border rounded-xl">
            {DAYS.map((day) => (
              <SelectItem key={day} value={day}>
                {day}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
