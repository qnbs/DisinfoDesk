import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { dismissOnboarding } from './onboarding';
import { mockAiProviderRoutes } from './aiMocks';

test('Dark, Light, and System apply immediately and the selected preference survives reload', async ({ page }) => {
  await mockAiProviderRoutes(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('#/settings');
  await dismissOnboarding(page);
  await page.goto('#/settings');

  const preference = (value: 'dark' | 'light' | 'system') => page.locator(`input[name="appearancePreference"][value="${value}"]`);
  await expect(preference('dark')).toBeChecked();

  await preference('dark').focus();
  await page.keyboard.press('ArrowRight');
  await expect(preference('light')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');

  await preference('light').check();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f5f7fb');
  const terminalMessage = page.locator('.appearance-dark-island .text-slate-300').first();
  await expect(terminalMessage).toBeVisible();
  await expect(terminalMessage).toHaveCSS('color', 'rgb(203, 213, 225)');
  const lightAudit = await new AxeBuilder({ page }).include('#main-content').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(lightAudit.violations.map(({ id }) => id)).toEqual([]);

  await page.emulateMedia({ contrast: 'more' });
  await expect(page.locator('#appearance-description')).toHaveCSS('color', 'rgb(51, 70, 95)');
  await page.emulateMedia({ contrast: 'no-preference' });

  await preference('system').check();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'dark');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('disinfodesk:appearance-preference'))).toBe('system');
  await page.reload();
  await expect(preference('system')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'dark');

  const darkAudit = await new AxeBuilder({ page }).include('#main-content').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(darkAudit.violations.map(({ id }) => id)).toEqual([]);
});

test('Light appearance preserves dark-console and image-overlay foreground contracts', async ({ page }) => {
  await page.goto('#/settings');
  await dismissOnboarding(page);
  await page.goto('#/settings');
  await page.locator('input[name="appearancePreference"][value="light"]').check();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');

  await page.goto('./#/help');
  const snippet = page.locator('.appearance-dark-island').filter({ hasText: /IndexedDB/i }).first();
  await expect(snippet).toBeVisible();
  await expect(snippet).toHaveCSS('background-color', 'rgb(2, 6, 23)');
  await expect(snippet).toHaveCSS('color', 'rgb(74, 222, 128)');

  await page.goto('./#/archive');
  const favorite = page.getByRole('button', { name: /Favoriten hinzufügen|Add to favorites/i }).first();
  await expect(favorite).toBeVisible();
  await expect(favorite).toHaveClass(/appearance-dark-island/);
  await expect(favorite).toHaveCSS('color', 'rgb(226, 232, 240)');
  await expect(favorite).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.8)');
});
