import { expect, type Page } from '@playwright/test';

/**
 * Chooses dark or light in the settings, as a user does. Writing the hint to localStorage is not enough: the stored
 * settings decide, and they replace it.
 */
export async function chooseAppearance(page: Page, appearance: 'dark' | 'light'): Promise<void> {
  await page.goto('./#/settings');
  await page.locator(`input[name="appearancePreference"][value="${appearance}"]`).check();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance);
}
