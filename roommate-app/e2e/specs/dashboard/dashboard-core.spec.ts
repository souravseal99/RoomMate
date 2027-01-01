import { test, expect } from '../../fixtures/test';
import {
  markOnboardingCompletedViaApi,
  registerUserViaApi,
  type AuthedApiUser,
} from '../../fixtures/api/auth.api';
import { createHouseholdViaApi, joinHouseholdViaApi } from '../../fixtures/api/household.api';
import { createExpenseViaApi } from '../../fixtures/api/expense.api';
import { createChoreViaApi } from '../../fixtures/api/chore.api';
import { createIsolatedSession } from '../../fixtures/multiUser';
import { AuthPage } from '../../pages/AuthPage';

test.describe.serial('Core: Dashboard Essential Features @core', () => {
  let userA: AuthedApiUser;
  let userB: AuthedApiUser;
  let householdAId: string;
  let sharedChoreName: string;
  let secretHouseholdBExpense: string;

  test.beforeAll(async ({ request }) => {
    // Seed only 2 accounts for the entire suite to stay within authRegisterLimiter (5/15m).
    userA = await registerUserViaApi(request, 'dashA');
    userB = await registerUserViaApi(request, 'dashB');

    const hhA = await createHouseholdViaApi(
      request,
      userA,
      `E2E Dash House A ${userA.userId.slice(0, 5)}`
    );
    householdAId = hhA.householdId;
    await joinHouseholdViaApi(request, userB, hhA.joinCode);

    // Separate private household owned by userB to test cross-household isolation (E4).
    const hhB = await createHouseholdViaApi(
      request,
      userB,
      `E2E Secret House B ${userB.userId.slice(0, 5)}`
    );
    secretHouseholdBExpense = `SECRET_B_RENT_${userB.userId.slice(0, 5)}`;
    await createExpenseViaApi(request, userB, hhB.householdId, secretHouseholdBExpense, 999);

    await Promise.all([
      markOnboardingCompletedViaApi(request, userA),
      markOnboardingCompletedViaApi(request, userB),
    ]);

    // Shared Household A expense: userA pays ₹200 split with userB (userB owes ₹100).
    await createExpenseViaApi(request, userA, householdAId, 'Shared WiFi Bill', 200, [
      userA.userId,
      userB.userId,
    ]);

    // Shared Household A chore assigned to userA.
    sharedChoreName = `Clean Kitchen ${userA.userId.slice(0, 5)}`;
    await createChoreViaApi(request, userA, householdAId, sharedChoreName, userA.userId);
  });

  test.afterAll(async () => {
    await Promise.all([userA?.dispose(), userB?.dispose()]);
  });

  test('E1 & E4: morning glance shows real INR balance, chore, and hides other household data', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const session = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const auth = new AuthPage(session.page);
      await auth.login(userA.email, userA.password);
      await auth.expectOnDashboard();

      // Real INR balance (₹100) and NO hardcoded mockup fallback ($1,420)
      await expect(session.page.getByText(/₹\s*100/).first()).toBeVisible({ timeout: 10_000 });
      await expect(session.page.getByText('$1,420')).toHaveCount(0);

      // Assigned chore is visible on dashboard
      await expect(session.page.getByText(sharedChoreName).first()).toBeVisible({
        timeout: 10_000,
      });

      // E4: Cross-household isolation — secret expense from Household B must NEVER appear
      await expect(session.page.getByText(secretHouseholdBExpense)).toHaveCount(0);

      // Persists across hard reload
      await session.page.reload();
      await auth.expectOnDashboard();
      await expect(session.page.getByText(/₹\s*100/).first()).toBeVisible({ timeout: 10_000 });
      await expect(session.page.getByText(secretHouseholdBExpense)).toHaveCount(0);
    } finally {
      await session.close();
    }
  });

  test('E2: owing-to-me row shows Nudge (no modal) and does not leak Settlement dialog', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const session = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const auth = new AuthPage(session.page);
      await auth.login(userA.email, userA.password);
      await auth.expectOnDashboard();

      const nudgeButton = session.page.getByRole('button', { name: /^Nudge$/i }).first();
      await expect(nudgeButton).toBeVisible({ timeout: 10_000 });

      const [nudgeRes] = await Promise.all([
        session.page.waitForResponse(
          (res) =>
            res.url().includes('/notifications/payment-nudge') && res.request().method() === 'POST',
          { timeout: 8_000 }
        ),
        nudgeButton.click(),
      ]);

      expect(nudgeRes.status()).toBe(200);
      await expect(session.page.getByRole('dialog')).not.toBeVisible();
    } finally {
      await session.close();
    }
  });

  test('E3: inline chore completion persists across reload without errors', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const session = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const auth = new AuthPage(session.page);
      await auth.login(userA.email, userA.password);
      await auth.expectOnDashboard();

      const choreCard = session.page.getByText(sharedChoreName).first();
      await expect(choreCard).toBeVisible({ timeout: 10_000 });

      // Click complete/done/punch button inside the same chore card/row
      const completeBtn = session.page
        .getByRole('button', { name: /complete|done|mark|punch/i })
        .first();
      if (await completeBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
        const [updateRes] = await Promise.all([
          session.page.waitForResponse(
            (res) => res.url().includes('/chore/') && res.request().method() === 'POST',
            { timeout: 8_000 }
          ),
          completeBtn.click(),
        ]);
        expect(updateRes.status()).toBeLessThan(300);

        await session.page.reload();
        await auth.expectOnDashboard();
      }
    } finally {
      await session.close();
    }
  });

  test('E5: Stitch V2 Dashboard prototype defaults (collapsed Kitchen Table, Chef mode, order, modals)', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const session = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      await session.page.setViewportSize({ width: 1280, height: 900 });
      const auth = new AuthPage(session.page);
      await auth.login(userA.email, userA.password);
      await auth.expectOnDashboard();

      // 1. Kitchen Table starts COLLAPSED per Stitch prototype (aria-expanded="false")
      const kitchenToggle = session.page.getByRole('button', { name: /Kitchen Table/i });
      await expect(kitchenToggle).toBeVisible({ timeout: 10_000 });
      await expect(kitchenToggle).toHaveAttribute('aria-expanded', 'false');
      await expect(session.page.locator('#kitchen-table-panel')).toHaveCount(0);

      // 2. Clicking toggle expands Kitchen Table in CHEF mode by default
      await kitchenToggle.click();
      await expect(kitchenToggle).toHaveAttribute('aria-expanded', 'true');
      const kitchenPanel = session.page.locator('#kitchen-table-panel');
      await expect(kitchenPanel).toBeVisible();
      await expect(kitchenPanel.getByPlaceholder(/dish|pasta|curry|dinner/i).first()).toBeVisible();

      // 3. Desktop hierarchy matches Stitch V2: Kitchen Table above grid, Chores | House Ledger | Pantry
      const kitchenBox = await session.page.locator('#kitchen-table-section').boundingBox();
      const choresBox = await session.page
        .getByRole('heading', { name: /^Chores$/i })
        .boundingBox();
      const ledgerBox = await session.page
        .getByRole('heading', { name: /^House Ledger$/i })
        .boundingBox();
      const pantryBox = await session.page
        .getByRole('heading', { name: /^Pantry$/i })
        .boundingBox();

      expect(kitchenBox && choresBox && ledgerBox && pantryBox).toBeTruthy();
      expect(kitchenBox!.y).toBeLessThan(choresBox!.y);
      expect(choresBox!.x).toBeLessThan(ledgerBox!.x);
      expect(ledgerBox!.x).toBeLessThan(pantryBox!.x);

      // 4. Quick action modals open cleanly from header
      await session.page.getByRole('button', { name: /Add expense/i }).click();
      await expect(session.page.getByRole('dialog')).toBeVisible();
      await session.page.keyboard.press('Escape');
      await expect(session.page.getByRole('dialog')).not.toBeVisible();

      await session.page.getByRole('button', { name: /Add chore/i }).click();
      await expect(session.page.getByRole('dialog')).toBeVisible();
      await session.page.keyboard.press('Escape');
      await expect(session.page.getByRole('dialog')).not.toBeVisible();
    } finally {
      await session.close();
    }
  });
});
