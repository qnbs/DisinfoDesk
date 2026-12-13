import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

test.describe('Production Reload & Boot Recovery (#516)', () => {
  test('reloads cleanly across repeated reloads and hash subroutes with persisted onboarding state', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('./');
    await dismissOnboarding(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });

    // Repeated normal reloads on persisted profile must render without hanging or reopening onboarding.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
      await expect(page.locator('[data-boot-recovery="true"]')).toHaveCount(0);
    }

    // Hash subroute reload preserves active route.
    await page.goto('./#/database');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    expect(errors).toEqual([]);
  });

  test('surfaces CSP-safe boot recovery UI instead of a blank screen when a startup chunk returns 0 bytes', async ({ page }) => {
    // Reproduce incident #516: a startup JS chunk returns HTTP 200 with 0 bytes.
    await page.route('**/assets/models-*.js', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/javascript; charset=utf-8',
        body: '',
      }),
    );

    await page.goto('./', { waitUntil: 'domcontentloaded' });

    const alert = page.locator('main.boot-recovery[role="alert"]');
    await expect(alert).toBeVisible({ timeout: 5000 });
    const reloadButton = alert.getByRole('button', { name: /^(seite neu laden|reload page)$/i });
    const cacheButton = alert.getByRole('button', { name: /app-cache|refresh app cache/i });
    await expect(reloadButton).toBeVisible();
    await expect(cacheButton).toBeVisible();

    // Remove the simulated 0-byte intercept and verify recovery via Reload button succeeds.
    await page.unroute('**/assets/models-*.js');
    await reloadButton.click();
    await dismissOnboarding(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
  });
});
