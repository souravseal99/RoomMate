import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SUGGESTED_HOUSEHOLD_NAMES } from '@/schemas/householdSchemas';
import type { OnboardingDraft } from './onboardingSteps';

interface HouseholdIdentityStepProps {
  draft: OnboardingDraft;
  error?: string;
  onChange: <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => void;
}

export function HouseholdIdentityStep({
  draft,
  error,
  onChange,
}: Readonly<HouseholdIdentityStepProps>) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="onb-household-name" className="text-xs font-bold text-foreground">
          {t('householdIdentity.name')}
        </Label>
        <Input
          id="onb-household-name"
          value={draft.householdName}
          onChange={(e) => onChange('householdName', e.target.value)}
          placeholder={t('householdIdentity.namePlaceholder')}
          aria-invalid={Boolean(error)}
          className="h-11 rounded-xl"
        />
        {error && <p className="text-xs text-destructive font-medium">{error}</p>}
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          {t('householdIdentity.suggestions')}
        </span>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_HOUSEHOLD_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => onChange('householdName', name)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-surface-container-low hover:bg-primary/10 hover:text-primary border border-border transition-colors cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="onb-unit" className="text-xs font-bold text-foreground">
            {t('householdIdentity.unitOrApt')}
          </Label>
          <Input
            id="onb-unit"
            value={draft.unitOrApt}
            onChange={(e) => onChange('unitOrApt', e.target.value)}
            placeholder={t('householdIdentity.unitPlaceholder')}
            className="h-11 rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="onb-roommates" className="text-xs font-bold text-foreground">
            {t('householdIdentity.targetRoommates')}
          </Label>
          <Input
            id="onb-roommates"
            type="number"
            min={2}
            max={12}
            value={draft.targetRoommates}
            onChange={(e) => onChange('targetRoommates', Number(e.target.value) || 2)}
            className="h-11 rounded-xl tabular-nums"
          />
        </div>
      </div>
    </div>
  );
}
