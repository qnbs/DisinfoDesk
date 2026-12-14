import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

/**
 * Runtime localization regression coverage (#225, #220, #202):
 * - Canonical English default for English and unsupported browser locales (fr-FR)
 * - Automatic German runtime start for German browser locales (de-DE)
 * - Explicit user override persisted across reloads with synchronized <html lang> and <title>
 */
test.describe('Canonical English-Primary & Bilingual Localization (#225)', () => {
  test('starts in English for en-US and unsupported fr-FR locales without German flash', async ({ browser, baseURL }) => {
    test.slow();
    for (const locale of ['en-US', 'fr-FR']) {
      const ctx = await browser.newContext({ locale });
      const page = await ctx.newPage();
      try {
        await page.goto(baseURL ?? 'http://localhost:4173/DisinfoDesk/');
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page).toHaveTitle('DisinfoDesk: The Encyclopedia');
        await dismissOnboarding(page);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page).toHaveTitle('DisinfoDesk: The Encyclopedia');
        await expect(page.locator('[data-command-palette-trigger="true"]')).toHaveAccessibleName('Open command palette');
      } finally {
        await ctx.close();
      }
    }
  });

  test('starts in German for de-DE and persists explicit language override across reloads', async ({ browser, baseURL }) => {
    test.slow();
    const ctx = await browser.newContext({ locale: 'de-DE' });
    const page = await ctx.newPage();
    try {
      await page.goto(baseURL ?? 'http://localhost:4173/DisinfoDesk/');
      await expect(page.locator('html')).toHaveAttribute('lang', 'de');
      await expect(page).toHaveTitle('DisinfoDesk: Das Lexikon');
      await dismissOnboarding(page);
      await expect(page.locator('[data-command-palette-trigger="true"]')).toHaveAccessibleName('Kommandopalette öffnen');
      expect(await page.evaluate(() => localStorage.getItem('disinfodesk:language-preference'))).toBeNull();

      // Explicit switch to English via Settings persists across reload even on a de-DE browser.
      await page.goto(`${baseURL ?? 'http://localhost:4173/DisinfoDesk/'}#/settings`);
      const enButton = page.getByRole('button', { name: /English/i }).first();
      await enButton.click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page).toHaveTitle('DisinfoDesk: The Encyclopedia');
      expect(await page.evaluate(() => localStorage.getItem('disinfodesk:language-preference'))).toBe('en');

      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page).toHaveTitle('DisinfoDesk: The Encyclopedia');
      await expect(page.locator('[data-command-palette-trigger="true"]')).toHaveAccessibleName('Open command palette');
    } finally {
      await ctx.close();
    }
  });
});
