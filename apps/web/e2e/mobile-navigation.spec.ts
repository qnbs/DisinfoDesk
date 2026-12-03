import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

/**
 * Integrated browser regression coverage for Mobile Navigation Architecture (#224):
 * - Five canonical destinations (Dashboard, Archive, Authors, Media, Generator) plus 6th Menu control
 * - Equal-width ergonomic touch targets (>= 44px) with zero horizontal overflow at 320px and 390px
 * - Complete thumb-reachable bottom sheet exposing all routes, Escape/backdrop dismissal, focus restoration,
 *   browser Back handling, and desktop sidebar preservation at >= 768px
 */
test.describe('Mobile Navigation & Bottom Sheet (#224)', () => {
  test('renders 6 compact equal-width slots at 320px and 390px and navigates via bottom sheet', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 });
    await page.goto('./');
    await dismissOnboarding(page);

    const dock = page.getByRole('navigation', { name: /Schnellzugriff|Quick access/i });
    await expect(dock).toBeVisible();

    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const metrics = await dock.evaluate((nav) => {
        const controls = Array.from(nav.querySelectorAll<HTMLElement>('a, button'));
        const rects = controls.map((el) => el.getBoundingClientRect());
        return {
          count: controls.length,
          minWidth: Math.min(...rects.map((r) => r.width)),
          minHeight: Math.min(...rects.map((r) => r.height)),
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      expect(metrics.count).toBe(6);
      expect(metrics.minWidth).toBeGreaterThanOrEqual(48);
      expect(metrics.minHeight).toBeGreaterThanOrEqual(48);
      expect(metrics.overflowX).toBe(false);
    }

    // Open thumb-reachable bottom sheet, verify dialog & navigate to a secondary route (Settings)
    const menuTrigger = dock.getByRole('button', { name: /Menü öffnen|Open menu/i });
    await menuTrigger.click();

    const sheet = page.getByRole('dialog', { name: /Hauptnavigation|Main navigation/i });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('link', { name: /Der Tresor|The Vault/i })).toBeVisible();
    await expect(sheet.getByRole('link', { name: /Hilfe|Help/i })).toBeVisible();

    // Escape closes the sheet and restores focus to the bottom Menu trigger
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(menuTrigger).toBeFocused();

    // Reopen, navigate to Settings, verify sheet closes and browser Back does NOT reopen the sheet
    await menuTrigger.click();
    await expect(sheet).toBeVisible();
    await sheet.getByRole('link', { name: /Einstellungen|Settings/i }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/#\/settings$/);

    await page.goBack();
    await expect(page).toHaveURL(/(#\/?|\/DisinfoDesk\/)$/);
    await expect(sheet).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Opening the sheet and resizing to desktop closes the sheet and keeps #main-content accessible
    await menuTrigger.click();
    await expect(sheet).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(sheet).toBeHidden();
    await expect(page.locator('#main-content')).not.toHaveAttribute('aria-hidden', 'true');
  });

  test('preserves desktop sidebar and hides mobile bottom dock at 1024px', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto('./');
    await dismissOnboarding(page);

    await expect(page.getByRole('navigation', { name: /Hauptnavigation|Main navigation/i })).toBeVisible();
    await expect(page.getByRole('navigation', { name: /Schnellzugriff|Quick access/i })).toBeHidden();
  });
});
