import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { UserDetailsStep } from '@/components/onboarding/UserDetailsStep';
import { HouseholdPathStep } from '@/components/onboarding/HouseholdPathStep';
import { HouseholdIdentityStep } from '@/components/onboarding/HouseholdIdentityStep';
import { HouseholdFinancesStep } from '@/components/onboarding/HouseholdFinancesStep';
import { HouseholdEssentialsStep } from '@/components/onboarding/HouseholdEssentialsStep';
import { JoinHouseholdStep } from '@/components/onboarding/JoinHouseholdStep';
import { useOnboardingWizard } from '@/hooks/useOnboardingWizard';
import { savePreferencesLocally, savePreferencesRemote } from '@/api/settingsApi';
import {
  useCreateHouseholdMutation,
  useJoinHouseholdMutation,
} from '@/hooks/queries/useHouseholdQueries';
import useHousehold from '@/hooks/useHousehold';
import { useTheme } from '@/contexts/ThemeContext';

export default function OnboardingPage() {
  const { t } = useTranslation(['common', 'onboarding']);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCode = (searchParams.get('code') || '').trim().toUpperCase();

  const { themeName } = useTheme();
  const { switchActiveHousehold } = useHousehold();
  const createMutation = useCreateHouseholdMutation();
  const joinMutation = useJoinHouseholdMutation();

  const wizard = useOnboardingWizard(initialCode);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  const isSubmitting = isSavingPrefs || createMutation.isPending || joinMutation.isPending;

  const persistUserPreferences = async (onboardingCompleted: boolean) => {
    const payload = {
      theme: themeName,
      language: wizard.draft.language,
      currency: wizard.draft.currency,
      dateFormat: wizard.draft.dateFormat,
      measurementUnit: wizard.draft.measurementUnit,
      onboardingCompleted,
      notifications: wizard.draft.notifications,
    };
    savePreferencesLocally(payload);
    try {
      await savePreferencesRemote(payload);
    } catch {
      // Local preferences remain saved; do not block onboarding if server prefs fail transiently
    }
  };

  const handleCreateHousehold = async () => {
    const budgetValue = wizard.draft.monthlyCommunalBudget.trim();
    const parsedBudget = budgetValue ? Number(budgetValue) : null;

    try {
      const response = await createMutation.mutateAsync({
        name: wizard.draft.householdName.trim(),
        settings: {
          unitOrApt: wizard.draft.unitOrApt.trim(),
          targetRoommates: wizard.draft.targetRoommates,
          billingCycleDay: wizard.draft.billingCycleDay,
          monthlyCommunalBudget:
            parsedBudget !== null && Number.isFinite(parsedBudget) && parsedBudget > 0
              ? parsedBudget
              : null,
          wifiSsid: wizard.draft.wifiSsid.trim(),
          wifiPassword: wizard.draft.wifiPassword.trim(),
          trashDay: wizard.draft.trashDay,
          currency: wizard.draft.currency,
        },
      });

      const created = response?.data?.household;
      if (created?.householdId) {
        switchActiveHousehold(created.householdId);
      }

      await persistUserPreferences(true);
      toast.success(t('onboarding:toasts.householdCreated', { name: wizard.draft.householdName }));
      navigate('/dashboard');
    } catch (err: any) {
      const message = err?.response?.data?.message || t('onboarding:errors.createFailed');
      setFieldError(message);
      toast.error(message);
    }
  };

  const handleJoinHousehold = async () => {
    const code = wizard.draft.inviteCode.trim().toUpperCase();
    if (code.length < 6 || code.length > 12) {
      setFieldError(t('onboarding:errors.inviteCodeRequired'));
      return;
    }

    try {
      const response = await joinMutation.mutateAsync({ inviteCode: code });
      const joinedId = response?.data?.household?.householdId || response?.data?.householdId;
      if (joinedId) {
        switchActiveHousehold(joinedId);
      }

      await persistUserPreferences(true);
      toast.success(t('onboarding:toasts.householdJoined'));
      navigate('/dashboard');
    } catch (err: any) {
      const message = err?.response?.data?.message || t('onboarding:errors.joinFailed');
      setFieldError(message);
      toast.error(message);
    }
  };

  const handleNext = async () => {
    setFieldError(undefined);

    if (wizard.currentStepId === 'user-details') {
      setIsSavingPrefs(true);
      try {
        await persistUserPreferences(false);
        toast.success(t('onboarding:toasts.preferencesSaved'));
      } finally {
        setIsSavingPrefs(false);
      }
      if (initialCode) {
        wizard.selectBranch('join');
        return;
      }
      wizard.goNext();
      return;
    }

    if (wizard.currentStepId === 'household-identity') {
      if (wizard.draft.householdName.trim().length < 2) {
        setFieldError(t('onboarding:errors.householdNameRequired'));
        return;
      }
      wizard.goNext();
      return;
    }

    if (wizard.currentStepId === 'join-household') {
      await handleJoinHousehold();
      return;
    }

    if (wizard.currentStepId === 'household-essentials') {
      await handleCreateHousehold();
      return;
    }

    wizard.goNext();
  };

  const handleSkip = async () => {
    setFieldError(undefined);
    if (wizard.currentStepId === 'household-essentials') {
      await handleCreateHousehold();
      return;
    }
    wizard.goNext();
  };

  const renderStepBody = () => {
    switch (wizard.currentStepId) {
      case 'user-details':
        return <UserDetailsStep draft={wizard.draft} onChange={wizard.updateDraft} />;
      case 'household-path':
        return <HouseholdPathStep onSelectBranch={wizard.selectBranch} />;
      case 'household-identity':
        return (
          <HouseholdIdentityStep
            draft={wizard.draft}
            error={fieldError}
            onChange={(k, v) => {
              setFieldError(undefined);
              wizard.updateDraft(k, v);
            }}
          />
        );
      case 'household-finances':
        return <HouseholdFinancesStep draft={wizard.draft} onChange={wizard.updateDraft} />;
      case 'household-essentials':
        return <HouseholdEssentialsStep draft={wizard.draft} onChange={wizard.updateDraft} />;
      case 'join-household':
        return (
          <JoinHouseholdStep
            draft={wizard.draft}
            error={fieldError}
            onChange={(k, v) => {
              setFieldError(undefined);
              wizard.updateDraft(k, v);
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <OnboardingShell
      title={t(`onboarding:${wizard.currentStep.titleKey}`)}
      subtitle={t(`onboarding:${wizard.currentStep.subtitleKey}`)}
      currentStepNumber={wizard.currentIndex + 1}
      totalSteps={wizard.totalSteps}
      progressPercent={wizard.progressPercent}
      canGoBack={!wizard.isFirstStep}
      optional={wizard.currentStep.optional}
      isLastStep={wizard.isLastStep}
      isSubmitting={isSubmitting}
      hideFooter={wizard.currentStepId === 'household-path'}
      nextLabel={
        wizard.currentStepId === 'join-household' ? t('onboarding:joinHousehold.submit') : undefined
      }
      onBack={wizard.goBack}
      onNext={handleNext}
      onSkip={handleSkip}
    >
      {renderStepBody()}
    </OnboardingShell>
  );
}
