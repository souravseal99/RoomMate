import { test, expect } from '../../fixtures/test';
import { markOnboardingCompletedViaApi, registerUserViaApi } from '../../fixtures/api/auth.api';
import { createHouseholdViaApi, joinHouseholdViaApi } from '../../fixtures/api/household.api';
import { createExpenseViaApi } from '../../fixtures/api/expense.api';
import { createIsolatedSession } from '../../fixtures/multiUser';
import { AuthPage } from '../../pages/AuthPage';

test.describe('Core: Multi-User Payment Nudge (Issue #195) @core', () => {
  test('clicking Nudge on Expenses sends payment reminder without opening settlement modal and enforces daily cooldown', async ({
    browser,
    baseURL,
    request,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';

    // 1. Setup: Taylor pays ₹150 split with Jordan (Jordan owes Taylor ₹75)
    const taylor = await registerUserViaApi(request, 'taylor');
    const jordan = await registerUserViaApi(request, 'jordan');

    const { householdId, joinCode } = await createHouseholdViaApi(
      request,
      taylor,
      `E2E Payment House ${taylor.userId.slice(0, 6)}`
    );
    await joinHouseholdViaApi(request, jordan, joinCode);
    await Promise.all([
      markOnboardingCompletedViaApi(request, taylor),
      markOnboardingCompletedViaApi(request, jordan),
    ]);

    await createExpenseViaApi(request, taylor, householdId, 'Shared groceries', 150, [
      taylor.userId,
      jordan.userId,
    ]);

    const taylorSession = await createIsolatedSession(browser, resolvedBaseURL);
    const jordanSession = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const taylorAuth = new AuthPage(taylorSession.page);
      const jordanAuth = new AuthPage(jordanSession.page);

      await Promise.all([
        taylorAuth.login(taylor.email, taylor.password),
        jordanAuth.login(jordan.email, jordan.password),
      ]);
      await Promise.all([taylorAuth.expectOnDashboard(), jordanAuth.expectOnDashboard()]);

      // 2. Action (E1): Taylor opens Expenses and clicks the real UI "Nudge" button
      await taylorSession.page.goto('/expenses');
      const nudgeButton = taylorSession.page.getByRole('button', { name: /^Nudge$/i }).first();
      await expect(nudgeButton).toBeVisible({ timeout: 10_000 });

      const [nudgeResponse] = await Promise.all([
        taylorSession.page.waitForResponse(
          (res) =>
            res.url().includes('/notifications/payment-nudge') && res.request().method() === 'POST',
          { timeout: 8_000 }
        ),
        nudgeButton.click(),
      ]);

      // 3. Expect: API succeeds & NO settlement modal opens
      expect(nudgeResponse.status()).toBe(200);
      await expect(taylorSession.page.getByRole('dialog')).not.toBeVisible();
      await expect(taylorSession.page.getByText(/Settle with/i)).not.toBeVisible();

      // 4. Expect (E4 & E5): Jordan sees payment nudge in Bell (sticky, no delete) & opening clears unread
      const jordanBell = jordanSession.page.getByRole('button', { name: /Notifications/i });
      await expect(jordanBell).toBeVisible({ timeout: 10_000 });
      await jordanBell.click();

      const reminderItem = jordanSession.page.getByText(/Payment reminder/i).first();
      await expect(reminderItem).toBeVisible({ timeout: 10_000 });
      await expect(
        jordanSession.page.getByRole('button', { name: /Delete notification/i }).first()
      ).not.toBeVisible();

      // 5. Edge: Taylor clicks Nudge a second time -> daily cooldown (429) toast
      const [secondNudgeResponse] = await Promise.all([
        taylorSession.page.waitForResponse(
          (res) =>
            res.url().includes('/notifications/payment-nudge') && res.request().method() === 'POST',
          { timeout: 8_000 }
        ),
        nudgeButton.click(),
      ]);
      expect(secondNudgeResponse.status()).toBe(429);
      await expect(taylorSession.page.getByText(/once per day|try again in/i).first()).toBeVisible({
        timeout: 8_000,
      });
    } finally {
      await Promise.all([taylorSession.close(), jordanSession.close()]);
    }
  });
});
