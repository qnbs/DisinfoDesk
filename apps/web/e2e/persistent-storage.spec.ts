import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { chooseAppearance } from './chooseAppearance';
import { dismissOnboarding } from './onboarding';

/** The browser decides whether it keeps the data, so its answer is replaced here: at first no, then yes. */
for (const { colorScheme, width } of [{ colorScheme: 'dark', width: 1280 }, { colorScheme: 'light', width: 390 }] as const) {
  test(`asks the browser to keep the data and shows its answer (${colorScheme}, ${width} px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      const answers = [false, true];
      Object.defineProperties(navigator.storage, {
        persisted: { value: async () => false },
        persist: { value: async () => answers.shift() ?? true },
      });
    });
    await page.goto('./#/settings');
    await dismissOnboarding(page);
    await chooseAppearance(page, colorScheme);
    await page.locator('#settings-tab-privacy').click();

    const setting = page.getByRole('region', { name: /Gespeicherte Daten behalten|Keep stored data/ });
    const answer = setting.getByRole('status');
    await expect(answer).toContainText(/darf der Browser|the browser may delete/);
    await setting.getByRole('button').click();
    await expect(answer).toContainText(/nicht zugestimmt|did not agree/);
    await testInfo.attach('refused', { body: await setting.screenshot(), contentType: 'image/png' });
    const audit = await new AxeBuilder({ page }).include('section[aria-labelledby="persistent-storage"]').analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);

    await setting.getByRole('button').click();
    await expect(answer).toContainText(/behält deine Daten|keeps your data/);
    await expect(answer).toBeFocused();
    await expect(setting.getByRole('button')).toHaveCount(0);
  });
}
