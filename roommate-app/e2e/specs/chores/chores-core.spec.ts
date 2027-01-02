import { test, expect } from '../../fixtures/test';
import {
  markOnboardingCompletedViaApi,
  registerUserViaApi,
  type AuthedApiUser,
} from '../../fixtures/api/auth.api';
import { createHouseholdViaApi, joinHouseholdViaApi } from '../../fixtures/api/household.api';
import { createChoreViaApi, nudgeChoreViaApi } from '../../fixtures/api/chore.api';
import { createIsolatedSession } from '../../fixtures/multiUser';
import { AuthPage } from '../../pages/AuthPage';

test.describe.serial('Core: Chores Essential Features @core', () => {
  let admin: AuthedApiUser;
  let flatmate: AuthedApiUser;
  let householdAId: string;
  let assignedChoreId: string;
  let assignedChoreName: string;
  let secretHouseholdBChore: string;

  test.beforeAll(async ({ request }) => {
    // Share 2 accounts across the suite to stay within authRegisterLimiter (5/15m).
    admin = await registerUserViaApi(request, 'choreAdmin');
    flatmate = await registerUserViaApi(request, 'choreMate');

    const hhA = await createHouseholdViaApi(
      request,
      admin,
      `E2E Chores House A ${admin.userId.slice(0, 5)}`
    );
    householdAId = hhA.householdId;
    await joinHouseholdViaApi(request, flatmate, hhA.joinCode);

    // Private household B owned by flatmate for cross-household isolation (CE4).
    const hhB = await createHouseholdViaApi(
      request,
      flatmate,
      `E2E Secret Chore House B ${flatmate.userId.slice(0, 5)}`
    );
    secretHouseholdBChore = `SECRET_B_CHORE_${flatmate.userId.slice(0, 5)}`;
    await createChoreViaApi(
      request,
      flatmate,
      hhB.householdId,
      secretHouseholdBChore,
      flatmate.userId
    );

    await Promise.all([
      markOnboardingCompletedViaApi(request, admin),
      markOnboardingCompletedViaApi(request, flatmate),
    ]);

    assignedChoreName = `Vacuum Hallway ${admin.userId.slice(0, 5)}`;
    assignedChoreId = await createChoreViaApi(
      request,
      admin,
      householdAId,
      assignedChoreName,
      flatmate.userId
    );
  });

  test.afterAll(async () => {
    await Promise.all([admin?.dispose(), flatmate?.dispose()]);
  });

  test('CE1 & CE4: assigned chore persists on /chores, notifies flatmate, and hides other household chores', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const adminSession = await createIsolatedSession(browser, resolvedBaseURL);
    const mateSession = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const adminAuth = new AuthPage(adminSession.page);
      const mateAuth = new AuthPage(mateSession.page);

      await Promise.all([
        adminAuth.login(admin.email, admin.password),
        mateAuth.login(flatmate.email, flatmate.password),
      ]);
      await Promise.all([adminAuth.expectOnDashboard(), mateAuth.expectOnDashboard()]);

      // CE4: Admin must see Household A chore, and NEVER Household B's secret chore
      await adminSession.page.goto('/chores');
      await expect(adminSession.page.getByText(assignedChoreName).first()).toBeVisible({
        timeout: 10_000,
      });
      await expect(adminSession.page.getByText(secretHouseholdBChore)).toHaveCount(0);

      // CE1: Assigned chore persists across reload & flatmate received assignment notification
      await adminSession.page.reload();
      await expect(adminSession.page.getByText(assignedChoreName).first()).toBeVisible({
        timeout: 10_000,
      });

      const mateBell = mateSession.page.getByRole('button', { name: /Notifications/i });
      await expect(mateBell).toBeVisible({ timeout: 10_000 });
      await mateBell.click();
      await expect(mateSession.page.getByText(/New duty assigned/i).first()).toBeVisible({
        timeout: 10_000,
      });
    } finally {
      await Promise.all([adminSession.close(), mateSession.close()]);
    }
  });

  test('CE3: chore nudge arrives in Bell and is preserved as sticky until completed', async ({
    browser,
    baseURL,
    request,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const mateSession = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      await nudgeChoreViaApi(request, admin, assignedChoreId);

      const mateAuth = new AuthPage(mateSession.page);
      await mateAuth.login(flatmate.email, flatmate.password);
      await mateAuth.expectOnDashboard();

      const mateBell = mateSession.page.getByRole('button', { name: /Notifications/i });
      await expect(mateBell).toBeVisible({ timeout: 10_000 });
      await mateBell.click();

      await expect(
        mateSession.page.getByText(new RegExp(assignedChoreName, 'i')).first()
      ).toBeVisible({ timeout: 10_000 });
      await expect(
        mateSession.page.getByRole('button', { name: /Delete notification/i }).first()
      ).not.toBeVisible();
    } finally {
      await mateSession.close();
    }
  });

  test('CE5: Stitch V2 Chores Refined B2 layout, real reminder, and modals', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const adminSession = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      await adminSession.page.setViewportSize({ width: 1280, height: 900 });
      const auth = new AuthPage(adminSession.page);
      await auth.login(admin.email, admin.password);
      await auth.expectOnDashboard();

      await adminSession.page.goto('/chores');
      await expect(adminSession.page.getByText(assignedChoreName).first()).toBeVisible({
        timeout: 10_000,
      });

      // 1. Desktop 6/6 grid: Active House Board left | Fridge Magnet Standings above Pin a New Chore right
      const boardBox = await adminSession.page
        .getByText(/Due Today|Active House Board/i)
        .first()
        .boundingBox();
      const standingsBox = await adminSession.page
        .getByText(/Fridge Magnet Standings/i)
        .first()
        .boundingBox();
      const pinBox = await adminSession.page
        .getByText(/Pin a New Chore|Fast Task|Add a Chore/i)
        .first()
        .boundingBox();

      expect(boardBox && standingsBox && pinBox).toBeTruthy();
      expect(boardBox!.x).toBeLessThan(standingsBox!.x);
      expect(standingsBox!.y).toBeLessThan(pinBox!.y);

      // 2. Focus card exposes Send reminder for flatmate-assigned chore (not self)
      const focusCard = adminSession.page.getByLabel('Focus chore');
      await expect(focusCard).toBeVisible();
      await expect(focusCard.getByRole('button', { name: /Send reminder/i })).toBeVisible();

      // 3. Add chore & Duty charter modals open cleanly and close with Escape
      await adminSession.page.getByRole('button', { name: /^Add chore$/i }).click();
      await expect(adminSession.page.getByRole('dialog')).toBeVisible();
      await adminSession.page.keyboard.press('Escape');
      await expect(adminSession.page.getByRole('dialog')).not.toBeVisible();

      await adminSession.page.getByRole('button', { name: /Duty charter/i }).click();
      await expect(adminSession.page.getByRole('dialog')).toBeVisible();
      await adminSession.page.keyboard.press('Escape');
      await expect(adminSession.page.getByRole('dialog')).not.toBeVisible();
    } finally {
      await adminSession.close();
    }
  });
});
