import { test, expect } from '../../fixtures/test';
import { buildTestUser } from '../../fixtures/api/auth.api';
import { AuthPage } from '../../pages/AuthPage';
import { OnboardingPage } from '../../pages/OnboardingPage';

test.describe('Core: Auth & Onboarding @core', () => {
  test('new user is guided through onboarding and lands on dashboard persistently', async ({
    page,
  }) => {
    const user = buildTestUser('onboard');
    const householdName = `E2E House ${user.name.slice(-6)}`;
    const auth = new AuthPage(page);
    const onboarding = new OnboardingPage(page);

    // 1. Register via UI -> must redirect to /onboarding (not straight to dashboard)
    await auth.register(user.name, user.email, user.password);
    await onboarding.expectRedirectedToOnboarding();

    // 2. Step 1: User preferences
    await onboarding.clickContinue();

    // 3. Step 2: Choose "Create a new household"
    await onboarding.chooseCreateHousehold();

    // 4. Step 3: Household identity
    await onboarding.fillHouseholdIdentity(householdName, 'Flat 302');
    await onboarding.clickContinue();

    // 5. Step 4: Household finances (defaults)
    await onboarding.clickContinue();

    // 6. Step 5: Essentials -> finish & land on /dashboard
    await onboarding.finishCreateHousehold();
    await expect(page.getByText(householdName).first()).toBeVisible({ timeout: 10_000 });

    // 7. Hard reload must stay on /dashboard and NOT bounce back to /onboarding
    await page.reload();
    await auth.expectOnDashboard();
    await expect(page.getByText(householdName).first()).toBeVisible({ timeout: 10_000 });
  });
});
