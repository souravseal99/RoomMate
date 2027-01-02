import { Home, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { OnboardingBranch } from './onboardingSteps';

interface HouseholdPathStepProps {
  onSelectBranch: (branch: OnboardingBranch) => void;
}

export function HouseholdPathStep({ onSelectBranch }: Readonly<HouseholdPathStepProps>) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <button
        type="button"
        onClick={() => onSelectBranch('create')}
        className="text-left p-5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border hover:border-primary/60 transition-colors cursor-pointer group flex flex-col gap-3 min-h-[140px]"
      >
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
          <Home className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="font-bold text-sm text-foreground">{t('householdPath.createTitle')}</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t('householdPath.createSubtitle')}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onSelectBranch('join')}
        className="text-left p-5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border hover:border-primary/60 transition-colors cursor-pointer group flex flex-col gap-3 min-h-[140px]"
      >
        <div className="w-10 h-10 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center group-hover:scale-105 transition-transform">
          <UserPlus className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="font-bold text-sm text-foreground">{t('householdPath.joinTitle')}</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t('householdPath.joinSubtitle')}
          </p>
        </div>
      </button>
    </div>
  );
}
