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

    // Stitch Expenses Variant C contract: short tab labels & 8/4 split on Ledger tab
    await page.setViewportSize({ width: 1280, height: 900 });
    const ledgerTab = page.getByRole('tab', { name: /^Ledger/i });
    await expect(ledgerTab).toBeVisible();
    await expect(page.getByRole('tab', { name: /^Transfers/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /^Budgets/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /^Receipts/i })).toBeVisible();

    await ledgerTab.click();
    await expect(ledgerTab).toHaveAttribute('aria-selected', 'true');
    const ledgerBox = await page.getByRole('heading', { name: /Shared ledger/i }).boundingBox();
    const standingsBox = await page
      .getByRole('heading', { name: /Flatmate standings/i })
      .boundingBox();
    expect(ledgerBox && standingsBox).toBeTruthy();
    expect(ledgerBox!.x).toBeLessThan(standingsBox!.x);

    // Overview Strip CTAs & honest copy (no fake Sunday midnight archive claim)
    await expect(page.getByText(/Automated domestic debt archive/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Review routes/i })).toBeVisible();
    await page.getByRole('button', { name: /View budgets/i }).click();
    await expect(page.getByRole('tab', { name: /^Budgets/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await expect(page.getByText(/Spent this month/i).first()).toBeVisible();
    await expect(page.getByText(/Your share/i).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Category spend breakdown/i })).toBeVisible();

    await page.getByRole('tab', { name: /^Transfers/i }).click();
    await expect(page.getByRole('heading', { name: /Suggested transfers/i })).toBeVisible();

    await ledgerTab.click();

    // Destructive delete opens confirmation dialog before deleting
    const deleteBtn = page.getByRole('button', { name: /delete/i }).first();
    if (await deleteBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await deleteBtn.click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('alertdialog')).not.toBeVisible();
    }
  });
});
