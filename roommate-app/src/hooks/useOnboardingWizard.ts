import { useCallback, useMemo, useState } from 'react';
import {
  getStepSequence,
  ONBOARDING_STEPS,
  type OnboardingBranch,
  type OnboardingDraft,
  type OnboardingStepId,
} from '@/components/onboarding/onboardingSteps';

const createInitialDraft = (initialCode: string): OnboardingDraft => ({
  language: 'en',
  currency: 'INR',
  dateFormat: 'DD/MM/YYYY',
  measurementUnit: 'Metric',
  notifications: {
    choreAssigned: true,
    choreDue: true,
    expenseAdded: true,
    settlementConfirmed: true,
    lowStockAlerts: true,
    frequency: 'instant',
  },
  householdName: '',
  unitOrApt: '',
  targetRoommates: 4,
  monthlyCommunalBudget: '',
  billingCycleDay: 1,
  wifiSsid: '',
  wifiPassword: '',
  trashDay: 'Wednesday',
  inviteCode: initialCode,
});

export function useOnboardingWizard(initialInviteCode = '') {
  const normalizedCode = initialInviteCode.trim().toUpperCase();
  const [branch, setBranch] = useState<OnboardingBranch | null>(normalizedCode ? 'join' : null);
  const [currentStepId, setCurrentStepId] = useState<OnboardingStepId>('user-details');
  const [draft, setDraft] = useState<OnboardingDraft>(() => createInitialDraft(normalizedCode));

  const sequence = useMemo(() => getStepSequence(branch), [branch]);
  const currentIndex = Math.max(0, sequence.indexOf(currentStepId));
  const currentStep = ONBOARDING_STEPS[currentStepId];
  const isFirstStep = currentIndex === 0;
  const isLastStep = currentIndex === sequence.length - 1;
  const progressPercent = Math.round(((currentIndex + 1) / sequence.length) * 100);

  const updateDraft = useCallback(
    <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => {
      setDraft((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const selectBranch = useCallback((nextBranch: OnboardingBranch) => {
    setBranch(nextBranch);
    setCurrentStepId(nextBranch === 'join' ? 'join-household' : 'household-identity');
  }, []);

  const goNext = useCallback(() => {
    const nextId = sequence[currentIndex + 1];
    if (nextId) {
      setCurrentStepId(nextId);
    }
  }, [sequence, currentIndex]);

  const goBack = useCallback(() => {
    const prevId = sequence[currentIndex - 1];
    if (prevId) {
      setCurrentStepId(prevId);
    }
  }, [sequence, currentIndex]);

  return {
    branch,
    draft,
    currentStepId,
    currentStep,
    currentIndex,
    totalSteps: sequence.length,
    progressPercent,
    isFirstStep,
    isLastStep,
    updateDraft,
    selectBranch,
    goNext,
    goBack,
  };
}
