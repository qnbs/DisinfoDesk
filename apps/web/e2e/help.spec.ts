import { test, expect } from '@playwright/test';
import { mockAiProviderRoutes } from './aiMocks';
import { dismissOnboarding } from './onboarding';

test.beforeEach(async ({ page }) => {
  await mockAiProviderRoutes(page);
});

test.describe('Help FAQ', () => {
  test('shows every expanded answer in full on a 320 px screen', async ({ page }) => {
    // Onboarding plus one transition per answer: allow more than the default 30 s on slow runners.
    test.slow();
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/#/help');
    await dismissOnboarding(page);
    // All Help tabs keep visible localized labels below the sm breakpoint (#382).
    const faqTab = page.locator('#main-content').getByRole('tab', { name: /FAQ/ });
    await expect(faqTab).toBeVisible();
    await faqTab.click();

    const toggles = page.locator('#main-content button[aria-controls^="faq-answer-"]');
    const count = await toggles.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const toggle = toggles.nth(i);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      const panelId = await toggle.getAttribute('aria-controls');
      const clip = page.locator(`#${panelId} > div`);
      // Nothing of the answer may overflow its clipping box once the panel has opened.
      await expect
        .poll(() => clip.evaluate((el) => el.scrollHeight - el.clientHeight))
        .toBeLessThanOrEqual(1);
      await expect.poll(() => clip.evaluate((el) => el.clientHeight)).toBeGreaterThan(0);
    }
  });
});
