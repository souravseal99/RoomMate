import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { OnboardingDraft } from './onboardingSteps';

interface JoinHouseholdStepProps {
  draft: OnboardingDraft;
  error?: string;
  onChange: <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => void;
}

export function JoinHouseholdStep({ draft, error, onChange }: Readonly<JoinHouseholdStepProps>) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="space-y-2">
      <Label htmlFor="onb-invite-code" className="text-xs font-bold text-foreground">
        {t('joinHousehold.inviteCode')}
      </Label>
      <Input
        id="onb-invite-code"
        value={draft.inviteCode}
        onChange={(e) => onChange('inviteCode', e.target.value.toUpperCase())}
        placeholder={t('joinHousehold.inviteCodePlaceholder')}
        aria-invalid={Boolean(error)}
        className="h-12 rounded-xl font-mono text-base tracking-widest uppercase"
      />
      {error && <p className="text-xs text-destructive font-medium">{error}</p>}
    </div>
  );
}
