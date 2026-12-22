import { expect, test, type Page, type Route } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

const AUTH_KEY = 'AQ.' + 'Ab8_-'.repeat(10);
const STANDARD_KEY = 'AIza' + 'A'.repeat(35);

/** Answers every request to Google locally and returns the keys that were sent. */
async function interceptGoogle(page: Page, answer: (route: Route) => Promise<void>): Promise<string[]> {
  const keys: string[] = [];
  await page.route('**/generativelanguage.googleapis.com/**', async (route) => {
    const request = route.request();
    expect(request.url()).not.toContain('Ab8_-');
    if (request.method() === 'GET') keys.push(request.headers()['x-goog-api-key'] ?? '');
    await answer(route);
  });
  return keys;
}

async function saveKey(page: Page, key: string) {
  await page.goto('./#/settings');
  await dismissOnboarding(page);
  await page.locator('#settings-tab-privacy').click();
  await page.getByLabel('Gemini API Key').fill(key);
  await page.getByRole('button', { name: 'Save key' }).first().click();
}

test.describe('Gemini key', () => {
  test.use({ locale: 'en-US', serviceWorkers: 'block' });

  for (const [name, key] of [['auth', AUTH_KEY], ['standard', STANDARD_KEY]] as const) {
    test(`tests and stores a new ${name} key`, async ({ page }) => {
      const keys = await interceptGoogle(page, (route) => route.fulfill({ json: { models: [] } }));
      await saveKey(page, key);
      await expect(page.getByText('API key validated')).toBeVisible();
      await expect(page.getByText('Encrypted in KeyVault', { exact: false })).toBeVisible();
      expect(keys[0]).toBe(key);
    });
  }

  test('does not store a key that Google rejects', async ({ page }) => {
    await interceptGoogle(page, (route) => route.fulfill({ status: 401, json: {} }));
    await saveKey(page, AUTH_KEY);
    await expect(page.getByText('Google rejected this API key')).toBeVisible();
    await expect(page.getByText('Encrypted in KeyVault', { exact: false })).toHaveCount(0);
  });

  test('says that a key is not verified when Google is unreachable', async ({ page }) => {
    await interceptGoogle(page, (route) => route.abort());
    await saveKey(page, AUTH_KEY);
    await expect(page.getByText('is not verified')).toBeVisible();
    await expect(page.getByText('API key validated')).toHaveCount(0);
  });
});
