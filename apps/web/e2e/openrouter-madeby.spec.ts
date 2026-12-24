import { expect, test } from '@playwright/test';
import { chooseAppearance } from './chooseAppearance';
import { dismissOnboarding } from './onboarding';

// OpenRouter is simulated, and requests of the service worker would pass by the simulation.
test.use({ serviceWorkers: 'block' });
// Not a real key.
const KEY = `sk-or-v1-${'0'.repeat(64)}`;
const CORS = { 'access-control-allow-origin': '*' };
const ANSWER = {
  model: 'z-ai/glm-5.3:free', provider: 'Example Host',
  choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({ title: 'Simulated memo', content: 'Text of the simulation.' }) } }],
  usage: { prompt_tokens: 10, completion_tokens: 20, cost: 0 },
};

for (const { colorScheme, width } of [{ colorScheme: 'dark', width: 1280 }, { colorScheme: 'light', width: 390 }] as const) {
  test(`names the model and the host below a satire (${colorScheme}, ${width} px)`, async ({ page }, testInfo) => {
    await page.route('https://openrouter.ai/api/v1/**', (route) => {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...CORS, 'access-control-allow-headers': '*' } });
      return route.fulfill({ headers: CORS, json: route.request().url().endsWith('/chat/completions') ? ANSWER : { data: [] } });
    });
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('./#/settings');
    await dismissOnboarding(page);
    await chooseAppearance(page, colorScheme);
    await page.locator('#settings-tab-intelligence').click();
    await page.getByRole('button', { name: /OpenRouter/ }).first().click();
    await page.locator('#settings-tab-privacy').click();
    const key = page.getByPlaceholder(/sk-or-/);
    await key.fill(KEY);
    await key.locator('xpath=following::button[1]').click();
    await expect(key).toHaveValue('');

    await page.goto('./#/satire');
    await page.getByRole('button', { name: /FABRIKATION STARTEN|INITIATE FABRICATION/i }).click();
    const note = page.getByText(/glm-5\.3.*Example Host/).first();
    await note.scrollIntoViewIfNeeded();
    await expect(note).toBeVisible();
    await testInfo.attach('made-by', { body: await page.screenshot(), contentType: 'image/png' });
  });
}
