import { expect, type Page } from '@playwright/test';

export class ExpensesPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/expenses');
    await expect(this.page).toHaveURL(/\/expenses/);
  }

  async logQuickExpense(amount: string, description: string) {
    await this.page
      .getByPlaceholder(/amount|0\.00/i)
      .first()
      .fill(amount);
    const noteInput = this.page.getByLabel(/optional bill note/i);
    await noteInput.fill(description);
    await this.page
      .getByRole('button', { name: /save & split/i })
      .filter({ visible: true })
      .first()
      .click();
  }

  async openTab(tabName: RegExp) {
    await this.page.getByRole('tab', { name: tabName }).click();
  }
}
