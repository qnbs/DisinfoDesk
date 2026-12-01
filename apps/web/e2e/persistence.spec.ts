/** What a user does must still be there after a reload and in a new tab (#208). */
import { expect, test } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

test.describe('persistence', () => {
  test('consent and content survive a reload and a new tab', async ({ page, context, baseURL }) => {
    const failures: string[] = [];
    page.on('console', (message) => {
      if (/Transaction failed|DataError|Decryption failed/.test(message.text())) failures.push(message.text());
    });

    await page.goto(baseURL!);
    await dismissOnboarding(page);
    const heading = page.locator('#main-content h1').first();
    await expect(heading).toBeVisible();
    await page.waitForTimeout(1500); // redux-persist writes asynchronously

    await page.reload();
    await expect(heading).toBeVisible();
    await expect(page.locator('[role="dialog"] input[type="checkbox"]')).toHaveCount(0);

    const second = await context.newPage();
    await second.goto(baseURL!);
    await expect(second.locator('#main-content h1').first()).toBeVisible();

    expect(failures).toEqual([]);
  });
});
