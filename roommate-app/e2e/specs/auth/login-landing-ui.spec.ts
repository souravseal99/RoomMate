import { test, expect } from '../../fixtures/test';

test.describe('Core: Login Landing UI @core', () => {
  test('fits desktop first fold (1440x900) with no overflow', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login');
    await expect(page.locator('#roommate-email')).toBeVisible();

    await expect
      .poll(async () =>
        page.evaluate(() => ({
          scrollHeight: document.documentElement.scrollHeight,
          scrollWidth: document.documentElement.scrollWidth,
        }))
      )
      .toEqual({ scrollWidth: 1440, scrollHeight: 900 });
  });

  test('removes demo filler and dead policy chrome while keeping form clean', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#roommate-email')).toBeVisible();

    const removedCopy = [
      'CO-LIVING OS',
      'Flat 4B',
      'Domestic Preview Locked',
      'Resident Noticeboard',
      'Flat Terms',
      'Resident Help Desk',
    ];

    for (const label of removedCopy) {
      await expect(page.getByText(label, { exact: false })).toHaveCount(0);
    }
  });

  test('uses a single Sign in / Create account switch', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#roommate-email')).toBeVisible();

    const createButtons = page.getByRole('button', { name: /create account|new flatmate/i });
    await expect(createButtons).toHaveCount(1);

    await createButtons.first().click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.locator('#roommate-name')).toBeVisible();

    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('#roommate-name')).toHaveCount(0);
  });

  test('defaults to Dark theme, toggles to White, and persists across reload', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#roommate-email')).toBeVisible();

    const html = page.locator('html');
    await expect(html).toHaveClass(/\bdark\b/);

    await page.getByRole('button', { name: /switch to white mode/i }).click();
    await expect(html).not.toHaveClass(/\bdark\b/);

    await page.reload();
    await expect(html).not.toHaveClass(/\bdark\b/);
  });

  test('exposes accessible auth controls and keeps mobile layout overflow-free', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login');

    await expect(page.locator('#roommate-email')).toBeVisible();
    await expect(page.locator('#roommate-password')).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with google/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with github/i })).toBeVisible();

    const submitButton = page.locator('form button[type="submit"]');
    await expect(submitButton).toBeVisible();
    const box = await submitButton.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
  });
});
