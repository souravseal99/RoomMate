import { expect, type Page } from '@playwright/test';

export class AuthPage {
  constructor(private readonly page: Page) {}

  async gotoLogin() {
    await this.page.goto('/login');
  }

  async gotoRegister() {
    await this.page.goto('/register');
  }

  async login(email: string, password: string) {
    await this.gotoLogin();
    await this.page.locator('#roommate-email').fill(email);
    await this.page.locator('#roommate-password').fill(password);
    await this.page.getByRole('button', { name: /sign in to account/i }).click();
    await this.page.waitForURL(/\/(dashboard|onboarding)/, { timeout: 15_000 });
  }

  async register(name: string, email: string, password: string) {
    await this.gotoRegister();
    await this.page.locator('#roommate-name').fill(name);
    await this.page.locator('#roommate-email').fill(email);
    await this.page.locator('#roommate-password').fill(password);
    await this.page.getByRole('button', { name: /create account/i }).click();
    await this.page.waitForURL(/\/(dashboard|onboarding)/, { timeout: 15_000 });
  }

  async expectOnDashboard() {
    await expect(this.page).toHaveURL(/\/dashboard/);
  }
}
