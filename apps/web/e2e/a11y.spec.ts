import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockAiProviderRoutes } from './aiMocks';
import { dismissOnboarding } from './onboarding';

test.beforeEach(async ({ page }) => {
  await mockAiProviderRoutes(page);
});

/** WCAG 2.x violations axe can detect — scoped to main shell to avoid flaky third-party overlays. */
async function expectNoA11yViolations(page: Page, selector = '#main-content'): Promise<void> {
  const results = await new AxeBuilder({ page })
    .include(selector)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  if (results.violations.length > 0) {
    const summary = results.violations
      .map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} node(s)`)
      .join('\n');
    expect(results.violations, `axe violations:\n${summary}`).toEqual([]);
  }
}

test.describe('Accessibility (axe-core)', () => {
  test('dashboard main content has no critical WCAG violations', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('settings page main content has no critical WCAG violations', async ({ page }) => {
    await page.goto('/#/settings');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible({ timeout: 10000 });
    await expectNoA11yViolations(page);
  });

  test('archive page main content has no critical WCAG violations', async ({ page }) => {
    await page.goto('/#/archive');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(800);
    await expectNoA11yViolations(page);
  });
});
