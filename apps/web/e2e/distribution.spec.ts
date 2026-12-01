/**
 * Distribution contract: the built app must actually run where it is served.
 * Runs against the Pages preview by default and against any deployment via E2E_BASE_URL.
 */
import { expect, test, type Page } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

interface Problems {
  pageErrors: string[];
  badResponses: string[];
}

function watch(page: Page, origin: string): Problems {
  const problems: Problems = { pageErrors: [], badResponses: [] };
  page.on('pageerror', (error) => problems.pageErrors.push(error.message));
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin !== origin) return;
    const type = response.headers()['content-type'] ?? '';
    const wrongScript = url.pathname.endsWith('.js') && !type.includes('javascript');
    const wrongStyle = url.pathname.endsWith('.css') && !type.includes('text/css');
    if (response.status() >= 400 || wrongScript || wrongStyle) {
      problems.badResponses.push(`${response.status()} ${type} ${url.pathname}`);
    }
  });
  return problems;
}

test.describe('distribution', () => {
  test('renders, and serves every script and stylesheet with the right type', async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL!).origin);
    await page.goto(baseURL!);
    await expect(page.locator('#root')).not.toBeEmpty();
    await dismissOnboarding(page);
    for (const route of ['archive', 'media', 'authors', 'virality', 'settings', 'help']) {
      await page.goto(`${baseURL}#/${route}`);
      await expect(page.locator('#main-content')).toBeVisible();
      await page.waitForLoadState('networkidle');
    }
    expect(problems).toEqual({ pageErrors: [], badResponses: [] });
  });

  test('manifest, icons and start URL resolve inside the base path', async ({ page, baseURL, request }) => {
    await page.goto(baseURL!);
    const manifestUrl = await page.locator('link[rel="manifest"]').evaluate((el) => (el as HTMLLinkElement).href);
    const response = await request.get(manifestUrl);
    expect(response.headers()['content-type']).toContain('application/manifest+json');
    const manifest = await response.json();
    expect(new URL(manifest.start_url, manifestUrl).href).toBe(baseURL);
    expect(new URL(manifest.scope, manifestUrl).href).toBe(baseURL);

    const icons: string[] = manifest.icons.map((icon: { src: string }) => new URL(icon.src, manifestUrl).href);
    const linked = await page.locator('link[rel*="icon"]').evaluateAll((els) => els.map((el) => (el as HTMLLinkElement).href));
    for (const url of new Set([...icons, ...linked])) {
      const icon = await request.get(url);
      expect(icon.status(), url).toBe(200);
      expect(icon.headers()['content-type'], url).toMatch(/^image\//);
    }
  });

  test('service worker controls the base scope and serves the app offline', async ({ page, baseURL, context }) => {
    await page.goto(baseURL!);
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(scope).toBe(baseURL);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#root')).not.toBeEmpty();
    await context.setOffline(false);
  });
});
