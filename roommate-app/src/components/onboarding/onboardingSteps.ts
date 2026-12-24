export type OnboardingBranch = 'create' | 'join';

export type OnboardingStepId =
  | 'user-details'
  | 'household-path'
  | 'household-identity'
  | 'household-finances'
  | 'household-essentials'
  | 'join-household';

export interface OnboardingStepDefinition {
  id: OnboardingStepId;
  titleKey:
    | 'steps.userDetails.title'
    | 'steps.householdPath.title'
    | 'steps.householdIdentity.title'
    | 'steps.householdFinances.title'
    | 'steps.householdEssentials.title'
    | 'steps.joinHousehold.title';
  subtitleKey:
    | 'steps.userDetails.subtitle'
    | 'steps.householdPath.subtitle'
    | 'steps.householdIdentity.subtitle'
    | 'steps.householdFinances.subtitle'
    | 'steps.householdEssentials.subtitle'
    | 'steps.joinHousehold.subtitle';
  optional: boolean;
}

export interface OnboardingDraft {
  // User preferences
  language: string;
  currency: string;
  dateFormat: string;
  measurementUnit: string;
  notifications: {
    choreAssigned: boolean;
    choreDue: boolean;
    expenseAdded: boolean;
    settlementConfirmed: boolean;
    lowStockAlerts: boolean;
    frequency: 'instant' | 'daily' | 'muted';
  };
  // Create household branch
  householdName: string;
  unitOrApt: string;
  targetRoommates: number;
  monthlyCommunalBudget: string;
  billingCycleDay: number;
  wifiSsid: string;
  wifiPassword: string;
  trashDay: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  // Join household branch
  inviteCode: string;
}

/**
 * OCP Step Registry: adding or reordering a step only changes this table.
 */
export const ONBOARDING_STEPS: Record<OnboardingStepId, OnboardingStepDefinition> = {
  'user-details': {
    id: 'user-details',
    titleKey: 'steps.userDetails.title',
    subtitleKey: 'steps.userDetails.subtitle',
    optional: false,
  },
  'household-path': {
    id: 'household-path',
    titleKey: 'steps.householdPath.title',
    subtitleKey: 'steps.householdPath.subtitle',
    optional: false,
  },
  'household-identity': {
    id: 'household-identity',
    titleKey: 'steps.householdIdentity.title',
    subtitleKey: 'steps.householdIdentity.subtitle',
    optional: false,
  },
  'household-finances': {
    id: 'household-finances',
    titleKey: 'steps.householdFinances.title',
    subtitleKey: 'steps.householdFinances.subtitle',
    optional: true,
  },
  'household-essentials': {
    id: 'household-essentials',
    titleKey: 'steps.householdEssentials.title',
    subtitleKey: 'steps.householdEssentials.subtitle',
    optional: true,
  },
  'join-household': {
    id: 'join-household',
    titleKey: 'steps.joinHousehold.title',
    subtitleKey: 'steps.joinHousehold.subtitle',
    optional: false,
  },
};

export function getStepSequence(branch: OnboardingBranch | null): OnboardingStepId[] {
  if (branch === 'join') {
    return ['user-details', 'household-path', 'join-household'];
  }
  return [
    'user-details',
    'household-path',
    'household-identity',
    'household-finances',
    'household-essentials',
  ];
}
