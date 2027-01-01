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

  test('HE3: Stitch V2 Spaces contract (short tabs, URL persistence, plain copy, modals)', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const session = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      await session.page.setViewportSize({ width: 1280, height: 900 });
      const auth = new AuthPage(session.page);
      await auth.login(admin.email, admin.password);
      await auth.expectOnDashboard();

      await session.page.goto('/households');
      await expect(session.page.getByText(householdAName).first()).toBeVisible({
        timeout: 10_000,
      });

      // 1. Short plain tab labels & Overview selected by default
      const overviewTab = session.page.getByRole('tab', { name: /^Overview$/i });
      const expensesTab = session.page.getByRole('tab', { name: /^Expenses$/i });
      const peopleTab = session.page.getByRole('tab', { name: /^People$/i });
      const invitesTab = session.page.getByRole('tab', { name: /^Invites$/i });
      const exitTab = session.page.getByRole('tab', { name: /^Exit$/i });

      await expect(overviewTab).toBeVisible();
      await expect(overviewTab).toHaveAttribute('aria-selected', 'true');
      await expect(expensesTab).toBeVisible();
      await expect(peopleTab).toBeVisible();
      await expect(invitesTab).toBeVisible();
      await expect(exitTab).toBeVisible();

      // 1b. Desktop 4/8 sticky-rail layout matches Stitch Spaces V2
      const railBox = await session.page
        .getByLabel('Active space and quick controls')
        .boundingBox();
      const tablistBox = await session.page
        .getByRole('tablist', { name: 'Household sections' })
        .boundingBox();
      expect(railBox && tablistBox).toBeTruthy();
      expect(railBox!.x).toBeLessThan(tablistBox!.x);

      // 2. Zero corporate / conflicting Passkey jargon
      for (const banned of [
        'Parity Telemetry',
        'Pre-Flight Audit',
        'Cascade Archive Action',
        'Governance Consensus Protocol',
        'Passkey',
      ]) {
        await expect(session.page.getByText(banned, { exact: false })).toHaveCount(0);
      }

      // 3. Switching tabs updates URL & survives reload
      await peopleTab.click();
      await expect(peopleTab).toHaveAttribute('aria-selected', 'true');
      await expect(session.page.getByRole('heading', { name: /^People$/i })).toBeVisible();
      await session.page.reload();
      await expect(session.page.getByRole('tab', { name: /^People$/i })).toHaveAttribute(
        'aria-selected',
        'true',
        { timeout: 10_000 }
      );

      // 4. Invites & Exit tabs show plain headings and real actions
      await session.page.getByRole('tab', { name: /^Invites$/i }).click();
      await expect(session.page.getByRole('heading', { name: /Invite flatmates/i })).toBeVisible();

      await session.page.getByRole('tab', { name: /^Exit$/i }).click();
      await expect(session.page.getByRole('heading', { name: /Leave space/i })).toBeVisible();
      await expect(session.page.getByRole('heading', { name: /Delete space/i })).toBeVisible();

      // 5. Invite & Settings modals open cleanly and dismiss on Escape
      await session.page
        .getByRole('button', { name: /^Invite$/i })
        .first()
        .click();
      await expect(session.page.getByRole('dialog')).toBeVisible();
      await session.page.keyboard.press('Escape');
      await expect(session.page.getByRole('dialog')).not.toBeVisible();
    } finally {
      await session.close();
    }
  });
});
