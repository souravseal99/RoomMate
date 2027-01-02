import { test, expect } from '../../fixtures/test';
import {
  markOnboardingCompletedViaApi,
  registerUserViaApi,
  type AuthedApiUser,
} from '../../fixtures/api/auth.api';
import { createHouseholdViaApi, joinHouseholdViaApi } from '../../fixtures/api/household.api';
import { addCartItemViaApi, createInventoryItemViaApi } from '../../fixtures/api/inventory.api';
import { createIsolatedSession } from '../../fixtures/multiUser';
import { AuthPage } from '../../pages/AuthPage';

test.describe.serial('Core: Inventory & Shopping Cart @core', () => {
  let userA: AuthedApiUser;
  let userB: AuthedApiUser;
  let householdAId: string;
  let sharedInventoryName: string;
  let sharedCartItemName: string;
  let secretHouseholdBItem: string;

  test.beforeAll(async ({ request }) => {
    // Share 2 accounts across the suite to stay within authRegisterLimiter (5/15m).
    userA = await registerUserViaApi(request, 'invA');
    userB = await registerUserViaApi(request, 'invB');

    const hhA = await createHouseholdViaApi(
      request,
      userA,
      `E2E Pantry House A ${userA.userId.slice(0, 5)}`
    );
    householdAId = hhA.householdId;
    await joinHouseholdViaApi(request, userB, hhA.joinCode);

    // Private household B owned by userB for cross-household isolation (IE1).
    const hhB = await createHouseholdViaApi(
      request,
      userB,
      `E2E Secret Pantry B ${userB.userId.slice(0, 5)}`
    );
    secretHouseholdBItem = `SECRET_B_SAFFRON_${userB.userId.slice(0, 5)}`;
    await createInventoryItemViaApi(request, userB, hhB.householdId, secretHouseholdBItem, 1, 2);

    await Promise.all([
      markOnboardingCompletedViaApi(request, userA),
      markOnboardingCompletedViaApi(request, userB),
    ]);

    sharedInventoryName = `Olive Oil ${userA.userId.slice(0, 5)}`;
    sharedCartItemName = `Oat Milk ${userA.userId.slice(0, 5)}`;
    await createInventoryItemViaApi(request, userA, householdAId, sharedInventoryName, 1, 2);
    await addCartItemViaApi(request, userA, householdAId, sharedCartItemName, 2);
  });

  test.afterAll(async () => {
    await Promise.all([userA?.dispose(), userB?.dispose()]);
  });

  test('IE1 & IE2: pantry item persists, hides other household items, and cart is shared across flatmates', async ({
    browser,
    baseURL,
  }) => {
    const resolvedBaseURL = baseURL || 'http://localhost:5173';
    const sessionA = await createIsolatedSession(browser, resolvedBaseURL);
    const sessionB = await createIsolatedSession(browser, resolvedBaseURL);

    try {
      const authA = new AuthPage(sessionA.page);
      const authB = new AuthPage(sessionB.page);

      await Promise.all([
        authA.login(userA.email, userA.password),
        authB.login(userB.email, userB.password),
      ]);
      await Promise.all([authA.expectOnDashboard(), authB.expectOnDashboard()]);

      // IE1: User A sees Household A pantry item, persists on reload, and NEVER sees Household B item
      await sessionA.page.goto('/inventory');
      await expect(sessionA.page.getByText(sharedInventoryName).first()).toBeVisible({
        timeout: 10_000,
      });
      await expect(sessionA.page.getByText(secretHouseholdBItem)).toHaveCount(0);

      await sessionA.page.reload();
      await expect(sessionA.page.getByText(sharedInventoryName).first()).toBeVisible({
        timeout: 10_000,
      });

      // IE2: Shared communal shopping cart — User B sees the item User A added
      await sessionB.page.goto('/inventory');
      const cartTabB = sessionB.page.getByRole('tab', { name: /cart|shopping|list/i }).first();
      if (await cartTabB.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await cartTabB.click();
      }
      await expect(sessionB.page.getByText(sharedCartItemName).first()).toBeVisible({
        timeout: 10_000,
      });

      // IE3: Stitch Pantry V2 layout: Stock Health left of Cart on top (7/5), Pantry Ledger below full-width
      await sessionA.page.setViewportSize({ width: 1280, height: 900 });
      const stockBox = await sessionA.page
        .getByLabel('Restock summary and quick staples')
        .boundingBox();
      const cartBox = await sessionA.page.getByLabel('In-store grocery checklist').boundingBox();
      const shelfBox = await sessionA.page.getByText(sharedInventoryName).first().boundingBox();

      expect(stockBox && cartBox && shelfBox).toBeTruthy();
      expect(stockBox!.x).toBeLessThan(cartBox!.x);
      expect(shelfBox!.y).toBeGreaterThan(stockBox!.y);
    } finally {
      await Promise.all([sessionA.close(), sessionB.close()]);
    }
  });
});
