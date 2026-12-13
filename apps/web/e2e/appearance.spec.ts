import { expect, test, type Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { dismissOnboarding } from './onboarding';
import { mockAiProviderRoutes } from './aiMocks';
import { waitForVisualReadiness } from './visualReadiness';

test('Dark, Light, and System apply immediately and the selected preference survives reload', async ({ page }) => {
  await mockAiProviderRoutes(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('#/settings');
  await dismissOnboarding(page);
  await page.goto('#/settings');

  const preference = (value: 'dark' | 'light' | 'system') => page.locator(`input[name="appearancePreference"][value="${value}"]`);
  await expect(preference('dark')).toBeChecked();

  await preference('dark').focus();
  await page.keyboard.press('ArrowRight');
  await expect(preference('light')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');

  await preference('light').check();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f5f7fb');
  const terminalMessage = page.locator('.appearance-dark-island .text-slate-300').first();
  await expect(terminalMessage).toBeVisible();
  await expect(terminalMessage).toHaveCSS('color', 'rgb(203, 213, 225)');
  await waitForVisualReadiness(page);
  const lightAudit = await new AxeBuilder({ page }).include('#main-content').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(lightAudit.violations.map(({ id }) => id)).toEqual([]);

  await page.emulateMedia({ contrast: 'more' });
  await expect(page.locator('#appearance-description')).toHaveCSS('color', 'rgb(51, 70, 95)');
  await page.emulateMedia({ contrast: 'no-preference' });

  await preference('system').check();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'dark');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('disinfodesk:appearance-preference'))).toBe('system');
  await page.reload();
  await expect(preference('system')).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'dark');

  await waitForVisualReadiness(page);
  const darkAudit = await new AxeBuilder({ page }).include('#main-content').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(darkAudit.violations.map(({ id }) => id)).toEqual([]);
});

test('Light appearance preserves dark-console and image-overlay foreground contracts', async ({ page }) => {
  await page.goto('#/settings');
  await dismissOnboarding(page);
  await page.goto('#/settings');
  await page.locator('input[name="appearancePreference"][value="light"]').check();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');

  await page.goto('./#/help');
  await page.getByRole('tab', { name: /System-Handbuch|System Manual/ }).click();
  await page.getByRole('button', { name: /Verschlüsselte Speicherung|Encrypted Storage/ }).click();
  const snippet = page.locator('.appearance-dark-island').filter({ hasText: /dbService\.put/ });
  await expect(snippet).toBeVisible();
  await expect(snippet).toHaveCSS('background-color', 'rgb(2, 6, 23)');
  expect((await measureContrast(snippet)).ratio).toBeGreaterThanOrEqual(4.5);

  await page.goto('./#/archive');
  const favorite = page.getByRole('button', { name: /Favoriten hinzufügen|Add to favorites/i }).first();
  await expect(favorite).toBeVisible();
  await expect(favorite).toHaveClass(/appearance-dark-island/);
  const overlay = await measureContrast(favorite);
  expect(overlay.backgroundOpacity).toBeCloseTo(0.8, 2);
  expect(overlay.ratio).toBeGreaterThanOrEqual(3);

  await page.goto('./#/media');
  const spotlight = page.locator('.appearance-dark-island button.appearance-primary-control').first();
  await expect(spotlight).toBeEnabled();
  await waitForVisualReadiness(page);
  expect((await measureContrast(spotlight)).ratio).toBeGreaterThanOrEqual(4.5);

  await page.goto('./#/editor');
  const primaryButton = page.locator('button.appearance-primary-control').first();
  await expect(primaryButton).toBeEnabled();
  await waitForVisualReadiness(page);
  const resting = await measureContrast(primaryButton);
  expect(resting.ratio, `${resting.foreground} on ${resting.background}`).toBeGreaterThanOrEqual(4.5);

  await primaryButton.hover();
  await waitForVisualReadiness(page);
  const hovered = await measureContrast(primaryButton);
  expect(hovered.background).not.toBe(resting.background);
  expect(hovered.ratio, `${hovered.foreground} on ${hovered.background}`).toBeGreaterThanOrEqual(4.5);
});

test('Author Library category buttons never crush on mobile (#376) and live Dark-to-Light switch updates Sidebar and Archive colors (#189)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./#/authors');
  await dismissOnboarding(page);

  const assertAuthorControls = async () => {
    const categoryButtons = page.locator('#main-content button[aria-pressed]');
    await expect(categoryButtons).toHaveCount(8); // 3 view toggles + 5 category buttons
    const metrics = await categoryButtons.evaluateAll((buttons) =>
      buttons.map((btn) => {
        const rect = btn.getBoundingClientRect();
        return {
          text: (btn.textContent ?? '').trim(),
          scrollWidth: btn.scrollWidth,
          clientWidth: btn.clientWidth,
          width: rect.width,
          height: rect.height,
          left: rect.left,
          right: rect.right,
        };
      }),
    );

    const viewToggles = metrics.filter((m) => m.text.length === 0);
    expect(viewToggles).toHaveLength(3);
    for (const toggle of viewToggles) {
      expect(toggle.width).toBeGreaterThanOrEqual(44);
      expect(toggle.height).toBeGreaterThanOrEqual(44);
    }

    const overflowMetrics = metrics.filter((m) => m.text.length > 0);
    expect(overflowMetrics.length).toBe(5);
    for (let i = 0; i < overflowMetrics.length; i += 1) {
      expect(
        overflowMetrics[i].scrollWidth,
        `Category button "${overflowMetrics[i].text}" overflowed`,
      ).toBeLessThanOrEqual(overflowMetrics[i].clientWidth + 2);
      if (i > 0) {
        expect(overflowMetrics[i].left).toBeGreaterThanOrEqual(overflowMetrics[i - 1].right - 1);
      }
    }
  };

  await assertAuthorControls();

  await page.setViewportSize({ width: 390, height: 844 });
  await assertAuthorControls();

  // Network view renders reduced-motion static layout + keyboard-accessible profile index with 0 WCAG 2.2 AA violations (#376)
  const networkToggle = page.getByRole('button', { name: /Netzwerkansicht|Network View/i });
  await networkToggle.click();
  await expect(networkToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#main-content canvas[role="img"]')).toBeVisible();
  await expect(page.locator('#main-content button[data-navigation-focus-key^="author-network:"]').first()).toBeVisible();
  await waitForVisualReadiness(page);
  const authorsAudit = await new AxeBuilder({ page })
    .include('#main-content')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(authorsAudit.violations.map(({ id }) => id)).toEqual([]);

  // Switch live from Dark to Light on Desktop and verify Sidebar + Archive titles snap to Light ink immediately
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./#/archive');
  await expect(page.locator('#main-content article h3').first()).toBeVisible();

  await page.keyboard.press('Control+k');
  const dialog = page.locator('[data-omnisearch-dialog="true"]');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('combobox').fill('/light');
  await expect(dialog.locator('#omnisearch-option-action-act-theme-light')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');

  const inactiveSidebarLink = page.locator('#nav-sidebar a[href="#/"]');
  await expect(inactiveSidebarLink).toHaveCSS('color', 'rgb(51, 65, 85)');
  const firstCardTitle = page.locator('#main-content article h3').first();
  await expect(firstCardTitle).toHaveCSS('color', 'rgb(23, 37, 58)');
});

test('Compact 1024px German layouts avoid crushed Vault grid, clipped Virality/Generator/Settings controls, and overflowing Help tabs (#189)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('./#/database');
  await dismissOnboarding(page);

  // Vault: uses overlay below 80rem (1280px) so the middle record-list panel never crushes to ~62px
  await expect(page.getByTestId('vault-card')).toHaveAttribute('data-vault-overlay', 'true');
  const vaultPanel = page.locator('[data-testid="vault-card"] [role="tabpanel"]');
  await expect(vaultPanel).toBeVisible();
  const vaultWidth = await vaultPanel.evaluate((el) => el.getBoundingClientRect().width);
  expect(vaultWidth).toBeGreaterThanOrEqual(360);

  const assertNoButtonOverflow = async (route: string, readySelector: string) => {
    await page.goto(route);
    await expect(page.locator(readySelector).first()).toBeVisible();
    const overflows = await page.locator('#main-content button, #main-content [role="tab"], #main-content [role="switch"]').evaluateAll((els) =>
      els
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })
        .filter((el) => el.scrollWidth > el.clientWidth + 3)
        .map((el) => ({
          text: (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 60),
          scrollWidth: Math.round(el.scrollWidth),
          clientWidth: Math.round(el.clientWidth),
        })),
    );
    expect(overflows, `Overflowing controls on ${route}`).toEqual([]);
  };

  await assertNoButtonOverflow('./#/virality', '[data-testid="r-value-readout"]');
  await assertNoButtonOverflow('./#/satire', '#satire-archetype-heading');
  await assertNoButtonOverflow('./#/settings', 'input[name="appearancePreference"]');
  await assertNoButtonOverflow('./#/help', '#main-content [role="tablist"]');

  // Help tablist wraps cleanly at 1024px so all 5 tabs remain visible without horizontal clipping
  const helpTablist = page.locator('#main-content [role="tablist"]');
  await expect(helpTablist).toBeVisible();
  const tabOverflow = await helpTablist.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(tabOverflow).toBeLessThanOrEqual(2);
});

function measureContrast(locator: Locator) {
  return locator.evaluate((element) => {
    const styles = getComputedStyle(element);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is required to measure computed colors in sRGB');
    const linear = (value: number) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    const sample = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].map((channel) => channel / 255);
    };
    const luminance = (channels: number[]) => {
      const [red, green, blue] = channels.map(linear);
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const foreground = styles.color;
    const background = styles.backgroundColor;
    const [red, green, blue, backgroundOpacity] = sample(background);
    // A black image scrim has its weakest contrast over a white image.
    const backdrop = [red, green, blue].map((channel) => channel * backgroundOpacity + 1 - backgroundOpacity);
    const first = luminance(sample(foreground));
    const second = luminance(backdrop);
    return {
      foreground,
      background,
      backgroundOpacity,
      ratio: (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05),
    };
  });
}
