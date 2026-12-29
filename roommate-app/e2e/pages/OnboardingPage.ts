import { expect, type Page } from '@playwright/test';

export class OnboardingPage {
  constructor(private readonly page: Page) {}

  async expectRedirectedToOnboarding() {
    await expect(this.page).toHaveURL(/\/onboarding/, { timeout: 15_000 });
  }

  async clickContinue() {
    await this.page.getByRole('button', { name: /^continue$/i }).click();
  }

  async chooseCreateHousehold() {
    await this.page.getByRole('button', { name: /create a new household/i }).click();
  }

  async fillHouseholdIdentity(name: string, unit = 'Apt 4B') {
    await this.page.locator('#onb-household-name').fill(name);
    await this.page.locator('#onb-unit').fill(unit);
  }

  async finishCreateHousehold() {
    const finishOrSkip = this.page
      .getByRole('button', { name: /finish|skip|save & finish|complete/i })
      .first();
    await finishOrSkip.click();
    await expect(this.page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
  }
}
