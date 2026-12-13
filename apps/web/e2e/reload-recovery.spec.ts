import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

test.describe('Production Reload & Boot Recovery (#516)', () => {
  test('reloads cleanly across repeated reloads and hash subroutes with persisted onboarding state', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('./');
    await dismissOnboarding(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });

    for (let attempt = 0; attempt < 2; attempt += 1) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
      await expect(page.locator('[data-boot-recovery="true"]')).toHaveCount(0);
    }

    await page.goto('./#/database');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
    expect(errors).toEqual([]);
  });

  test('remains usable without main stylesheet and strictly preserves foreign caches on shared origins', async ({ page }) => {
    const cspErrors: string[] = [];
    page.on('console', (msg) => {
      if (/Content Security Policy|CSP/i.test(msg.text())) cspErrors.push(msg.text());
    });

    // Seed both DisinfoDesk-owned and foreign sibling-project caches plus English preference before failure.
    await page.goto('./');
    const origin = new URL(page.url()).origin;
    await page.evaluate(async (appOrigin) => {
      localStorage.setItem('disinfodesk:language-preference', 'en');
      localStorage.setItem('other-project', 'keep');
      await (await caches.open('disinfodesk-images')).put('/DisinfoDesk/sample.png', new Response('x'));
      await (await caches.open('other-project-cache')).put('/OtherApp/data.json', new Response('keep'));
      await (await caches.open(`workbox-precache-v2-${appOrigin}/OtherApp/`)).put('/OtherApp/index.html', new Response('keep'));
    }, origin);

    // Simulate #516 with BOTH a 0-byte JS startup chunk AND an unavailable 0-byte main stylesheet.
    await page.route('**/assets/models-*.js', (route) =>
      route.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', body: '' }),
    );
    await page.route('**/assets/index-*.css', (route) =>
      route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: '' }),
    );

    await page.reload({ waitUntil: 'domcontentloaded' });

    const alert = page.locator('main.boot-recovery[role="alert"]');
    await expect(alert).toBeVisible({ timeout: 5000 });
    await expect(alert.getByRole('heading', { name: 'DisinfoDesk could not finish loading' })).toBeVisible();
    const cacheButton = alert.getByRole('button', { name: 'Refresh app cache & reload' });
    await expect(cacheButton).toBeVisible();
    expect(cspErrors).toEqual([]);

    // Lift simulated deployment failure and trigger scoped cache recovery.
    await page.unroute('**/assets/models-*.js');
    await page.unroute('**/assets/index-*.css');
    await cacheButton.click();

    await dismissOnboarding(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });

    const remaining = await page.evaluate(async (appOrigin) => ({
      ownImageCache: await caches.has('disinfodesk-images'),
      foreignCache: await caches.has('other-project-cache'),
      foreignWorkboxCache: await caches.has(`workbox-precache-v2-${appOrigin}/OtherApp/`),
      foreignStorage: localStorage.getItem('other-project'),
    }), origin);

    expect(remaining).toEqual({
      ownImageCache: false,
      foreignCache: true,
      foreignWorkboxCache: true,
      foreignStorage: 'keep',
    });
  });

  test('fires watchdog during stalled startup and auto-dismisses once a slow app mount succeeds', async ({ page }) => {
    let releaseModule!: () => void;
    const gate = new Promise<void>((resolve) => {
      releaseModule = resolve;
    });

    await page.route('**/assets/models-*.js', async (route) => {
      await gate;
      await route.continue();
    });

    // Do not wait for domcontentloaded because a stalled ES module delays DOMContentLoaded.
    await page.goto('./', { waitUntil: 'commit' });

    const alert = page.locator('main.boot-recovery[role="alert"]');
    await expect(alert).toBeVisible({ timeout: 13000 });

    // Release the stalled module to prove slow legitimate startup completes and dismisses the overlay.
    releaseModule();
    await expect(alert).toHaveCount(0, { timeout: 10000 });
    await dismissOnboarding(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10000 });
  });
});
