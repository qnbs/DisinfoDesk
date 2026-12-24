import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { chooseAppearance } from './chooseAppearance';
import { dismissOnboarding } from './onboarding';

const TITLE = 'Restored from a file';
const FILE = {
  meta: { app: 'DisinfoDesk_Vault', version: 4, timestamp: 1_790_000_000_000 },
  analyses: [{
    id: 't4', title: TITLE, timestamp: 1_790_000_000_000, language: 'en',
    data: { fullDescription: 'Text', originStory: 'Text', debunking: 'Text', scientificConsensus: 'Text', sources: [] },
  }],
};

for (const { colorScheme, width } of [{ colorScheme: 'dark', width: 1280 }, { colorScheme: 'light', width: 390 }] as const) {
  test(`reads an export back in and keeps it after a reload (${colorScheme}, ${width} px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('./#/settings');
    await dismissOnboarding(page);
    await chooseAppearance(page, colorScheme);
    await page.locator('#settings-tab-privacy').click();

    const section = page.getByRole('region', { name: /Export wieder einlesen|Read an export back in/ });
    const status = section.getByRole('status');
    const file = { name: 'export.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(FILE)) };
    await section.locator('input[type="file"]').setInputFiles(file);
    await expect(status).toContainText(/: 1 (neu|new), 0/);
    await testInfo.attach('preview', { body: await section.screenshot(), contentType: 'image/png' });
    const audit = await new AxeBuilder({ page }).include('section[aria-labelledby="restore-export"]').analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);

    await section.getByRole('button', { name: /Fehlendes hinzufügen|Add what is missing/ }).click();
    await expect(status).toContainText(/Fertig|Done/);
    await expect(status).toBeFocused();

    await page.reload();
    await page.goto('./#/analyses');
    await expect(page.getByText(TITLE).first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-appearance', colorScheme);

    // The same file has nothing new any more.
    await page.goto('./#/settings');
    await page.locator('#settings-tab-privacy').click();
    await section.locator('input[type="file"]').setInputFiles(file);
    await expect(status).toContainText(/: 0 (neu|new), 1/);
    await expect(section.getByRole('button', { name: /Fehlendes hinzufügen|Add what is missing/ })).toHaveCount(0);
  });
}
