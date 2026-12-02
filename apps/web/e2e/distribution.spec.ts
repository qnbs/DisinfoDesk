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

const EXPECTED_TYPES: ReadonlyArray<readonly [extension: string, type: string]> = [
  ['.js', 'javascript'],
  ['.css', 'text/css'],
];

function hasWrongType(pathname: string, type: string): boolean {
  const expected = EXPECTED_TYPES.find(([extension]) => pathname.endsWith(extension));
  return expected !== undefined && !type.includes(expected[1]);
}

function watch(page: Page, origin: string): Problems {
  const problems: Problems = { pageErrors: [], badResponses: [] };
  page.on('pageerror', (error) => problems.pageErrors.push(error.message));
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin !== origin) return;
    const type = response.headers()['content-type'] ?? '';
    const failed = [response.status() >= 400, hasWrongType(url.pathname, type)].includes(true);
    if (failed) problems.badResponses.push(`${response.status()} ${type} ${url.pathname}`);
  });
  return problems;
}

test.describe('distribution', () => {
  test('renders, and serves every script and stylesheet with the right type', async ({ page, baseURL }) => {
    const problems = watch(page, new URL(baseURL!).origin);
    await page.goto(baseURL!);
    await expect(page.locator('#root')).not.toBeEmpty();
    await dismissOnboarding(page);
    const heading = page.locator('#main-content h1').first();
    const seen: string[] = [];
    for (const route of ['archive', 'media', 'authors', 'virality', 'settings', 'help']) {
      await page.goto(`${baseURL}#/${route}`);
      // Each route has its own heading, so a stale or empty page cannot pass.
      await expect(async () => {
        const text = (await heading.innerText()).trim();
        expect(text).not.toBe('');
        expect(seen).not.toContain(text);
      }).toPass();
      seen.push((await heading.innerText()).trim());
    }
    expect(problems).toEqual({ pageErrors: [], badResponses: [] });
  });

  test('contacts no third party, neither before nor after consent', async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const foreign: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && url.origin !== origin) foreign.push(request.url());
    });
    await page.goto(baseURL!, { waitUntil: 'networkidle' });
    expect(foreign, 'before consent').toEqual([]);

    await dismissOnboarding(page);
    for (const route of ['archive', 'media', 'authors', 'settings']) {
      await page.goto(`${baseURL}#/${route}`);
      await page.waitForLoadState('networkidle');
    }
    expect(foreign, 'after consent, without a configured provider').toEqual([]);
    // The bundled font is really used.
    const faces = await page.evaluate(async () => (await document.fonts.load('500 16px Inter', 'Aä')).length);
    expect(faces).toBeGreaterThan(0);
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
    await dismissOnboarding(page);
    const heading = page.locator('#main-content h1').first();
    // textContent, as toHaveText compares it: innerText follows CSS, and the header sets titles in capitals.
    const startHeading = (await heading.textContent()) ?? '';
    const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
    expect(scope).toBe(baseURL);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    await context.setOffline(true);
    await page.reload();
    await dismissOnboarding(page);
    // An error screen would also fill #root; only the start page has this heading.
    await expect(heading).toHaveText(startHeading);
    await context.setOffline(false);
  });
});
