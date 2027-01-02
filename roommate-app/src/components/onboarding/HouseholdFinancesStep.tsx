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

interface HouseholdFinancesStepProps {
  draft: OnboardingDraft;
  onChange: <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => void;
}

export function HouseholdFinancesStep({ draft, onChange }: Readonly<HouseholdFinancesStepProps>) {
  const { t } = useTranslation('onboarding');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-foreground">
            {t('householdFinances.currency')}
          </Label>
          <Select value={draft.currency} onValueChange={(val) => onChange('currency', val)}>
            <SelectTrigger className="w-full min-h-[44px] rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border rounded-xl">
              <SelectItem value="INR">INR (₹)</SelectItem>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="EUR">EUR (€)</SelectItem>
              <SelectItem value="GBP">GBP (£)</SelectItem>
              <SelectItem value="CAD">CAD (C$)</SelectItem>
              <SelectItem value="AUD">AUD (A$)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="onb-billing-day" className="text-xs font-bold text-foreground">
            {t('householdFinances.billingCycleDay')}
          </Label>
          <Input
            id="onb-billing-day"
            type="number"
            min={1}
            max={31}
            value={draft.billingCycleDay}
            onChange={(e) => onChange('billingCycleDay', Number(e.target.value) || 1)}
            className="h-11 rounded-xl tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="onb-budget" className="text-xs font-bold text-foreground">
          {t('householdFinances.monthlyBudget')}
        </Label>
        <Input
          id="onb-budget"
          type="number"
          min={0}
          step="0.01"
          value={draft.monthlyCommunalBudget}
          onChange={(e) => onChange('monthlyCommunalBudget', e.target.value)}
          placeholder={t('householdFinances.monthlyBudgetPlaceholder')}
          className="h-11 rounded-xl tabular-nums"
        />
      </div>
    </div>
  );
}
