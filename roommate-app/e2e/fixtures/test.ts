import { test as base, expect, type Page } from '@playwright/test';

/**
 * Shared Playwright test fixture.
 * Automatically fails a test if unexpected browser console errors
 * or 5xx API responses occur during the flow.
 */
export const test = base.extend<{
  consoleErrors: string[];
  serverErrors: string[];
}>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(msg.text());
        }
      });
      await use(errors);
      expect(errors, `Unexpected console errors:\n${errors.join('\n')}`).toEqual([]);
    },
    { auto: true },
  ],
  serverErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('response', (res) => {
        if (res.status() >= 500) {
          errors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
        }
      });
      await use(errors);
      expect(errors, `Unexpected 5xx responses:\n${errors.join('\n')}`).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect, type Page };
