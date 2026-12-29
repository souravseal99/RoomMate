import { test, expect } from '../../fixtures/test';
import { markOnboardingCompletedViaApi, registerUserViaApi } from '../../fixtures/api/auth.api';
import { createHouseholdViaApi, joinHouseholdViaApi } from '../../fixtures/api/household.api';
import { createChoreViaApi, nudgeChoreViaApi } from '../../fixtures/api/chore.api';
import { createIsolatedSession } from '../../fixtures/multiUser';
import { AuthPage } from '../../pages/AuthPage';

test.describe('Core: Multi-User Chore Nudge Notification @core', () => {
  test('chore nudge from admin is visible to flatmate in an isolated session', async ({
    browser,
    baseURL,
    request,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';

    // 1. Seed 2 distinct users inside the same household
    const admin = await registerUserViaApi(request, 'admin');
    const flatmate = await registerUserViaApi(request, 'mate');

    const { householdId, joinCode } = await createHouseholdViaApi(
      request,
      admin,
      `E2E Multi House ${admin.userId.slice(0, 6)}`
    );
    await joinHouseholdViaApi(request, flatmate, joinCode);
    await Promise.all([
      markOnboardingCompletedViaApi(request, admin),
      markOnboardingCompletedViaApi(request, flatmate),
    ]);

    const choreName = `Take out trash ${admin.userId.slice(0, 5)}`;
    const choreId = await createChoreViaApi(
      request,
      admin,
      householdId,
      choreName,
      flatmate.userId
    );

    // 2. Open two completely isolated browser contexts (separate cookies, storage & SSE streams)
    const adminSession = await createIsolatedSession(browser, resolvedBaseURL);
    const mateSession = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const adminAuth = new AuthPage(adminSession.page);
      const mateAuth = new AuthPage(mateSession.page);

      await Promise.all([
        adminAuth.login(admin.email, admin.password),
        mateAuth.login(flatmate.email, flatmate.password),
      ]);

      await mateAuth.expectOnDashboard();

      // 3. Admin sends a nudge for Flatmate's upcoming chore
      await nudgeChoreViaApi(request, admin, choreId);

      // 4. Flatmate sees the nudge notification in their activity feed (live or after reload)
      const nudgeText = mateSession.page.getByText(new RegExp(`nudged you for.*${choreName}`, 'i'));
      try {
        await expect(nudgeText.first()).toBeVisible({ timeout: 8_000 });
      } catch {
        await mateSession.page.reload();
        await expect(nudgeText.first()).toBeVisible({ timeout: 10_000 });
      }
    } finally {
      await Promise.all([adminSession.close(), mateSession.close()]);
    }
  });
});
