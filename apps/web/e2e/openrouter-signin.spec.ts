import { expect, test } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

// OpenRouter is simulated, and requests of the service worker would pass by the simulation.
test.use({ serviceWorkers: 'block' });
// Not a real key.
const KEY = `sk-or-v1-${'0'.repeat(64)}`;

test('signs in at OpenRouter, comes back to the folder of the app and stores the key', async ({ page }, testInfo) => {
  const exchanged: Record<string, string>[] = [];
  await page.route('https://openrouter.ai/auth?**', async (route) => {
    const asked = new URL(route.request().url()).searchParams;
    const back = new URL(asked.get('callback_url')!);
    back.search = new URLSearchParams({ code: 'simulated-code', state: asked.get('state')! }).toString();
    await route.fulfill({ status: 302, headers: { location: back.href } });
  });
  await page.route('https://openrouter.ai/api/v1/auth/keys', async (route) => {
    exchanged.push(route.request().postDataJSON() as Record<string, string>);
    await route.fulfill({ json: { key: KEY }, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('./#/settings');
  await dismissOnboarding(page);
  await page.locator('#settings-tab-intelligence').click();
  await page.locator('#settings-tab-privacy').click();
  await page.getByRole('button', { name: /Bei OpenRouter anmelden|Sign in at OpenRouter/ }).click();

  const status = page.getByRole('status').filter({ hasText: /Angemeldet|Signed in/ });
  await expect(status).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  expect(page.url()).toMatch(/#\/settings$/);
  expect(exchanged).toHaveLength(1);
  expect(exchanged[0]).toMatchObject({ code: 'simulated-code', code_challenge_method: 'S256' });
  await testInfo.attach('signed-in', { body: await page.screenshot(), contentType: 'image/png' });

  // Stored encrypted, not in plain sight, and the code does not work a second time.
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toContain('sk-or-');
  await page.reload();
  await expect(page.getByRole('button', { name: /Bei OpenRouter anmelden|Sign in at OpenRouter/ })).toBeVisible();
  expect(exchanged).toHaveLength(1);
});
