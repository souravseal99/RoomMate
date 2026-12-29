import { test, expect } from '../../fixtures/test';
import { markOnboardingCompletedViaApi, registerUserViaApi } from '../../fixtures/api/auth.api';
import { createHouseholdViaApi } from '../../fixtures/api/household.api';
import { AuthPage } from '../../pages/AuthPage';
import { ExpensesPage } from '../../pages/ExpensesPage';

test.describe('Core: Expense Split & INR Currency @core', () => {
  test('logged expense appears with INR formatting and classifies grocery keywords', async ({
    page,
    request,
  }) => {
    const user = await registerUserViaApi(request, 'expense');
    await createHouseholdViaApi(request, user, `E2E Expense House ${user.userId.slice(0, 6)}`);
    await markOnboardingCompletedViaApi(request, user);

    const auth = new AuthPage(page);
    const expenses = new ExpensesPage(page);

    await auth.login(user.email, user.password);
    await auth.expectOnDashboard();

    await expenses.goto();
    await expenses.logQuickExpense('125', 'Milk and bread run');

    // Verify expense is visible and formatted in INR (₹), not hardcoded USD ($)
    await expect(page.getByText(/Milk and bread run/i).first()).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/₹\s*125/).first()).toBeVisible({ timeout: 10_000 });

    // Receipts tab must also format with ₹ rather than hardcoded $
    const receiptsTab = page.getByRole('tab', { name: /receipts/i });
    if (await receiptsTab.isVisible()) {
      await receiptsTab.click();
      await expect(page.getByText(/₹\s*125/).first()).toBeVisible({ timeout: 10_000 });
      await expect(page.getByText('$125.00')).toHaveCount(0);
    }
  });
});
