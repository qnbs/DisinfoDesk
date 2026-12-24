import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { chooseAppearance } from './chooseAppearance';
import { dismissOnboarding } from './onboarding';

// Requests of the service worker would pass by the block below.
test.use({ serviceWorkers: 'block' });

for (const { colorScheme, width } of [{ colorScheme: 'dark', width: 1280 }, { colorScheme: 'light', width: 390 }] as const) {
  test(`keeps the privacy requirement and the limit for OpenRouter (${colorScheme}, ${width} px)`, async ({ page }, testInfo) => {
    await page.route('https://openrouter.ai/**', (route) => route.abort());
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('./#/settings');
    await dismissOnboarding(page);
    await chooseAppearance(page, colorScheme);
    await page.locator('#settings-tab-intelligence').click();
    await page.getByRole('button', { name: /OpenRouter/ }).first().click();

    const privacy = page.getByRole('group', { name: /Wer deine Eingaben erhalten darf|Who may receive your inputs/ });
    const costs = page.getByRole('region', { name: /Kosten und Grenzen|Costs and limits/ });
    await expect(privacy.locator('input[value="noCollection"]')).toBeChecked();
    await privacy.locator('input[value="any"]').check();
    await expect(privacy.getByRole('status')).toContainText(/Vertrauliches|confidential/);
    await costs.getByRole('spinbutton').fill('2.5');
    await costs.getByRole('button', { name: /Limit speichern|Save limit/ }).click();
    await expect(costs.getByRole('status').first()).toContainText(/2[.,]50/);
    await testInfo.attach('privacy', { body: await privacy.screenshot(), contentType: 'image/png' });
    await testInfo.attach('costs', { body: await costs.screenshot(), contentType: 'image/png' });
    const audit = await new AxeBuilder({ page }).include('#main-content').analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);

    await privacy.locator('input[value="nothingStored"]').check();
    await expect(privacy.getByRole('status')).toBeEmpty();
    await page.reload();
    await page.locator('#settings-tab-intelligence').click();
    await expect(privacy.locator('input[value="nothingStored"]')).toBeChecked();
    await expect(costs.getByRole('spinbutton')).toHaveValue('2.5');
  });
}
