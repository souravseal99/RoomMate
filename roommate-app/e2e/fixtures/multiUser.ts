import { type Browser, type BrowserContext, type Page } from '@playwright/test';

export interface IsolatedUserSession {
  context: BrowserContext;
  page: Page;
  close: () => Promise<void>;
}

/**
 * Opens an isolated BrowserContext with its own cookies, localStorage, and SSE stream.
 * Ideal for multi-user flows (e.g., Admin nudging a Flatmate or shared expense sync).
 */
export async function createIsolatedSession(
  browser: Browser,
  baseURL: string
): Promise<IsolatedUserSession> {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  return {
    context,
    page,
    close: async () => {
      await context.close();
    },
  };
}
