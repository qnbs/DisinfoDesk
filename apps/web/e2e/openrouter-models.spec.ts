import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { chooseAppearance } from './chooseAppearance';
import { dismissOnboarding } from './onboarding';

const listed = (id: string, name: string, price: string, parameters: string[]) => ({
  id, name, context_length: 128_000, architecture: { output_modalities: ['text'] },
  pricing: { prompt: price, completion: price }, supported_parameters: parameters,
});
const MODELS = {
  data: [
    listed('z-ai/glm-5.3:free', 'GLM 5.3 (free)', '0', ['structured_outputs']),
    listed('example/paid', 'Paid example', '0.000002', ['structured_outputs']),
    listed('example/plain', 'Free example without a format', '0', []),
  ],
};

// Requests of the service worker would pass by the simulated list.
test.use({ serviceWorkers: 'block' });

for (const { colorScheme, width } of [{ colorScheme: 'dark', width: 1280 }, { colorScheme: 'light', width: 390 }] as const) {
  test(`chooses a model of OpenRouter from the list (${colorScheme}, ${width} px)`, async ({ page }, testInfo) => {
    const headers: Record<string, string>[] = [];
    await page.route('https://openrouter.ai/api/v1/models**', async (route) => {
      headers.push(route.request().headers());
      await route.fulfill({ json: MODELS, headers: { 'access-control-allow-origin': '*' } });
    });
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('./#/settings');
    await dismissOnboarding(page);
    await chooseAppearance(page, colorScheme);
    // A rule for touch targets once enlarged radio buttons and checkboxes on phones.
    expect((await page.locator('input[name="appearancePreference"]').first().boundingBox())!.height).toBeLessThan(32);
    await page.locator('#settings-tab-intelligence').click();
    await page.getByRole('button', { name: /OpenRouter/ }).first().click();
    const choose = page.getByRole('button', { name: /^(Modell wählen|Choose a model)$/ });
    await expect(choose).toBeVisible();
    expect(headers).toEqual([]);

    await choose.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('listitem')).toHaveCount(3);
    expect(headers[0].authorization).toBeUndefined();
    const checkbox = dialog.getByRole('checkbox');
    expect((await checkbox.boundingBox())!.height).toBeLessThan(32);
    await testInfo.attach('models', { body: await page.screenshot(), contentType: 'image/png' });
    const audit = await new AxeBuilder({ page }).include('dialog').analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);

    await dialog.getByRole('combobox').first().selectOption('0');
    await expect(dialog.getByRole('listitem')).toHaveCount(2);
    await dialog.getByRole('button', { name: /Free example/ }).click();
    await expect(dialog).toHaveCount(0);
    await expect(choose).toBeFocused();
    await expect(page.getByText('Free example without a format')).toBeVisible();
    await testInfo.attach('chosen', { body: await page.screenshot(), contentType: 'image/png' });

    await page.reload();
    await page.locator('#settings-tab-intelligence').click();
    await expect(page.getByText('Free example without a format')).toBeVisible();
  });
}
