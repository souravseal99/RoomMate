import { test, expect } from '../../fixtures/test';
import {
  authHeaders,
  markOnboardingCompletedViaApi,
  registerUserViaApi,
  type AuthedApiUser,
} from '../../fixtures/api/auth.api';
import { createHouseholdViaApi, joinHouseholdViaApi } from '../../fixtures/api/household.api';
import { createIsolatedSession } from '../../fixtures/multiUser';
import { AuthPage } from '../../pages/AuthPage';

test.describe.serial('Core: Households Essential Features @core', () => {
  let admin: AuthedApiUser;
  let member: AuthedApiUser;
  let householdAId: string;
  let householdAName: string;
  let initialInviteCode: string;
  let secretHouseholdBName: string;

  test.beforeAll(async ({ request }) => {
    // Share 2 accounts across the suite to stay within authRegisterLimiter (5/15m).
    admin = await registerUserViaApi(request, 'hhAdmin');
    member = await registerUserViaApi(request, 'hhMember');

    householdAName = `E2E House A ${admin.userId.slice(0, 5)}`;
    const hhA = await createHouseholdViaApi(request, admin, householdAName);
    householdAId = hhA.householdId;
    initialInviteCode = hhA.joinCode;

    await joinHouseholdViaApi(request, member, initialInviteCode);

    // Private household owned by member for cross-household isolation (HE2).
    secretHouseholdBName = `SECRET_B_VILLA_${member.userId.slice(0, 5)}`;
    await createHouseholdViaApi(request, member, secretHouseholdBName);

    await Promise.all([
      markOnboardingCompletedViaApi(request, admin),
      markOnboardingCompletedViaApi(request, member),
    ]);
  });

  test.afterAll(async () => {
    await Promise.all([admin?.dispose(), member?.dispose()]);
  });

  test('HE1: admin sees household and invite code on /households, and rotation invalidates old code', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const adminSession = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const auth = new AuthPage(adminSession.page);
      await auth.login(admin.email, admin.password);
      await auth.expectOnDashboard();

      await adminSession.page.goto('/households');
      await expect(adminSession.page.getByText(householdAName).first()).toBeVisible({
        timeout: 10_000,
      });
      await expect(adminSession.page.getByText(initialInviteCode).first()).toBeVisible({
        timeout: 10_000,
      });

      // Cross-household isolation: admin must NEVER see member's private Household B
      await expect(adminSession.page.getByText(secretHouseholdBName)).toHaveCount(0);

      // Rotate invite code -> new code differs and old code stops working
      const rotateRes = await admin.api.post(`/household/${householdAId}/rotate-invite-code`, {
        headers: authHeaders(admin),
      });
      expect(rotateRes.ok()).toBe(true);
      const rotateBody = await rotateRes.json();
      const newCode = rotateBody?.data?.inviteCode as string;
      expect(newCode).toBeTruthy();
      expect(newCode).not.toBe(initialInviteCode);

      const oldJoinAttempt = await member.api.post(
        `/household/join/${encodeURIComponent(initialInviteCode)}`,
        { headers: authHeaders(member) }
      );
      expect(oldJoinAttempt.status()).toBe(400);

      await adminSession.page.reload();
      await expect(adminSession.page.getByText(newCode).first()).toBeVisible({ timeout: 10_000 });
    } finally {
      await adminSession.close();
    }
  });

  test('HE2: non-admin member is blocked from rotating invite code or deleting household (RBAC)', async () => {
    const rotateAttempt = await member.api.post(`/household/${householdAId}/rotate-invite-code`, {
      headers: authHeaders(member),
    });
    expect(rotateAttempt.status()).toBe(403);

    const deleteAttempt = await member.api.post('/household/delete', {
      headers: authHeaders(member),
      data: { householdId: householdAId },
    });
    expect(deleteAttempt.status()).toBe(403);
  });
});
