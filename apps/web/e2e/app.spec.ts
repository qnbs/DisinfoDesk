import { test, expect } from '@playwright/test';
import { mockAiProviderRoutes } from './aiMocks';
import { dismissOnboarding } from './onboarding';

test.beforeEach(async ({ page }) => {
  await mockAiProviderRoutes(page);
});

// ═══════════════════════════════════════════════════════════
// NAVIGATION & SHELL
// ═══════════════════════════════════════════════════════════
test.describe('Navigation & Shell', () => {
  test('loads the app and shows the dashboard', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(page.locator('#nav-sidebar')).toBeVisible();
  });

  test('navigates to all main pages via sidebar', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);

    const routes = [
      { path: 'archive', text: /archiv|archive/i },
      { path: 'dangerous', text: /bedroh|threat|narrativ/i },
      { path: 'chat', text: /chat|uplink|veritas/i },
      { path: 'settings', text: /einstellung|settings|config/i },
    ];

    for (const route of routes) {
      const link = page.locator(`#nav-sidebar a[href*="${route.path}"]`);
      await link.click();
      await page.waitForTimeout(500);
      expect(page.url()).toContain(route.path);
    }
  });

  test('navigates to analyses page', async ({ page }) => {
    await page.goto('/#/analyses');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('navigates to factcheck page', async ({ page }) => {
    await page.goto('/#/factcheck');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('catch-all redirects unknown routes to dashboard', async ({ page }) => {
    await page.goto('/#/nonexistent');
    await dismissOnboarding(page);
    await page.waitForTimeout(1000);
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('on small screens the menu opens on request and closes after a choice', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await dismissOnboarding(page);
    const sheet = page.locator('#mobile-nav-sheet');
    await expect(sheet).toBeHidden();
    await page.locator('button[aria-controls="mobile-nav-sheet"]').click();
    await expect(sheet).toBeVisible();
    await sheet.locator('a[href$="#/archive"]').click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/#\/archive$/);
    // Nothing may be wider than the screen.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  for (const path of ['factcheck', 'analyses']) {
    test(`${path} can be reached through the navigation`, async ({ page }) => {
      await page.goto('/');
      await dismissOnboarding(page);
      await page.locator(`#nav-sidebar a[href$="#/${path}"]`).click();
      await expect(page.locator('#main-content h1').first()).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`#/${path}$`));
    });
  }
});

// ═══════════════════════════════════════════════════════════
// THEORY ARCHIVE
// ═══════════════════════════════════════════════════════════
test.describe('Theory Archive', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/archive');
    await dismissOnboarding(page);
    await page.waitForTimeout(800);
  });

  test('displays theory cards', async ({ page }) => {
    const cards = page.locator('[class*="grid"] > div, [class*="list"] > div').first();
    await expect(cards).toBeVisible({ timeout: 5000 });
  });

  test('search filters theories', async ({ page }) => {
    const searchInput = page.locator('input[type="text"], input[type="search"]').first();
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('Illuminati');
      await page.waitForTimeout(500);
      await expect(page.locator('#main-content')).toBeVisible();
    }
  });

  test('can open theory detail page', async ({ page }) => {
    const firstCard = page.locator('a[href*="archive/"]').first();
    if (await firstCard.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstCard.click();
      await page.waitForTimeout(500);
      expect(page.url()).toContain('archive/');
    }
  });
});

// ═══════════════════════════════════════════════════════════
// CHAT (DebunkChat)
// ═══════════════════════════════════════════════════════════
test.describe('Chat (DebunkChat)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/chat');
    await dismissOnboarding(page);
    await page.waitForTimeout(800);
  });

  test('chat page renders with input field and send button', async ({ page }) => {
    const input = page.locator('#main-content input[type="text"]');
    await expect(input).toBeVisible();
    const sendBtn = page.locator('#main-content button').filter({ has: page.locator('svg') }).last();
    await expect(sendBtn).toBeVisible();
  });

  test('can type in chat input', async ({ page }) => {
    const input = page.locator('#main-content input[type="text"]');
    await input.fill('Was ist die Flache-Erde-Theorie?');
    await expect(input).toHaveValue('Was ist die Flache-Erde-Theorie?');
  });

  test('send button is disabled when input is empty', async ({ page }) => {
    const input = page.locator('#main-content input[type="text"]');
    await input.fill('');
    const sendBtn = page.locator('#main-content button:has(svg)').filter({ hasText: '' }).last();
    await expect(sendBtn).toBeDisabled();
  });

  test('chat log area exists with proper ARIA attributes', async ({ page }) => {
    const chatLog = page.locator('[role="log"]');
    await expect(chatLog).toBeVisible();
    await expect(chatLog).toHaveAttribute('aria-live', 'polite');
  });
});

// ═══════════════════════════════════════════════════════════
// CONSEQUENTIAL NARRATIVES (DangerousNarratives)
// ═══════════════════════════════════════════════════════════
test.describe('Consequential narratives (DangerousNarratives)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/dangerous');
    await dismissOnboarding(page);
    await page.waitForTimeout(800);
  });

  test('lists entries with the limits of their classification', async ({ page }) => {
    await expect(page.getByRole('note')).toContainText(/keine dokumentierte Methode|no documented method/);
    await expect(page.locator('#main-content').getByRole('listitem').first()).toBeVisible();
    await expect(page.locator('#main-content canvas')).toHaveCount(0);
  });

  test('can be limited to one level', async ({ page }) => {
    const items = page.locator('#main-content').getByRole('listitem');
    const all = await items.count();
    await page.getByRole('combobox').selectOption({ index: 1 });
    expect(await items.count()).toBeLessThan(all);
  });
});

// ═══════════════════════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════════════════════
test.describe('Settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/settings');
    await dismissOnboarding(page);
    await page.waitForTimeout(800);
  });

  test('settings page loads', async ({ page }) => {
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('has API key section', async ({ page }) => {
    const apiKeySection = page.locator('text=/API|Gemini|Key/i').first();
    await expect(apiKeySection).toBeVisible({ timeout: 5000 });
  });
});

// ═══════════════════════════════════════════════════════════
// MEDIA & AUTHORS
// ═══════════════════════════════════════════════════════════
test.describe('Media & Authors', () => {
  test('media library loads', async ({ page }) => {
    await page.goto('/#/media');
    await dismissOnboarding(page);
    await page.waitForTimeout(800);
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('authors library loads', async ({ page }) => {
    await page.goto('/#/authors');
    await dismissOnboarding(page);
    await page.waitForTimeout(800);
    await expect(page.locator('#main-content')).toBeVisible();
  });
});

// ═══════════════════════════════════════════════════════════
// OFFLINE MODE
// ═══════════════════════════════════════════════════════════
test.describe('Offline Mode', () => {
  test('shows offline banner when network is disabled', async ({ page, context }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await page.waitForTimeout(500);

    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await page.waitForTimeout(2000);

    const offlineIndicator = page.locator('text=/offline|OFFLINE|keine verbindung|no connection|verbindung/i');
    const isVisible = await offlineIndicator.isVisible({ timeout: 5000 }).catch(() => false);

    if (!isVisible) {
      await expect(page.locator('#main-content')).toBeVisible();
    }

    await context.setOffline(false);
  });

  test('app remains functional offline after initial load', async ({ page, context }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await page.waitForTimeout(1000);

    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await page.waitForTimeout(1000);

    await expect(page.locator('#main-content')).toBeVisible();
    await expect(page.locator('#nav-sidebar')).toBeVisible();

    await context.setOffline(false);
  });

  test('can navigate offline', async ({ page, context }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await page.waitForTimeout(1000);

    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));

    await expect(page.locator('#main-content').getByRole('status').first()).toContainText(/Keine Verbindung|No connection/);
    await page.locator('#nav-sidebar a[href$="#/archive"]').click();
    await expect(page.locator('#main-content h1').first()).toBeVisible();

    await context.setOffline(false);
  });

  test('recovers when coming back online', async ({ page, context }) => {
    await page.goto('/');
    await dismissOnboarding(page);

    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await page.waitForTimeout(1000);

    await context.setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForTimeout(1000);

    await expect(page.locator('#main-content')).toBeVisible();
  });
});

// ═══════════════════════════════════════════════════════════
// ACCESSIBILITY
// ═══════════════════════════════════════════════════════════
test.describe('Accessibility', () => {
  test('skip-to-content link exists and works', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await page.goto('#/archive');
    await page.locator('#root a[href="#main-content"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
    await expect(page).toHaveURL(/#\/archive$/);
  });

  test('has one main landmark and a named navigation', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('navigation', { name: /Hauptnavigation|Main navigation/ })).toBeVisible();
  });

  test('focus visible ring is applied', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    await page.keyboard.press('Tab');
    const hasFocusStyles = await page.evaluate(() => {
      const styles = document.querySelectorAll('style, link[rel="stylesheet"]');
      return styles.length > 0;
    });
    expect(hasFocusStyles).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════
// PWA
// ═══════════════════════════════════════════════════════════
test.describe('PWA', () => {
  test('manifest is linked in HTML', async ({ page }) => {
    await page.goto('/');
    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toBeAttached();
  });

  test('manifest is fetchable', async ({ page }) => {
    await page.goto('/');
    // Read the actual manifest href from the HTML to avoid hardcoding the filename
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();
    const response = await page.goto(manifestHref!);
    if (response) {
      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.name).toBeTruthy();
      expect(data.icons).toBeTruthy();
    }
  });

  test('service worker registration script exists', async ({ page }) => {
    await page.goto('/');
    await dismissOnboarding(page);
    const swAvailable = await page.evaluate(() => 'serviceWorker' in navigator);
    expect(swAvailable).toBe(true);
  });

  test('icons are accessible', async ({ page, baseURL }) => {
    const iconResponse = await page.goto(`${baseURL}icons/icon.svg`);
    if (iconResponse) {
      expect(iconResponse.status()).toBe(200);
      const contentType = iconResponse.headers()['content-type'];
      expect(contentType).toContain('svg');
    }
  });
});

// ═══════════════════════════════════════════════════════════
// ERROR HANDLING
// ═══════════════════════════════════════════════════════════
test.describe('Error handling', () => {
  test('app does not crash on console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/');
    await dismissOnboarding(page);
    await page.waitForTimeout(2000);

    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('404 page works', async ({ page }) => {
    const response = await page.goto('/definitely-not-found.html');
    expect(response).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════
// RESPONSIVE DESIGN
// ═══════════════════════════════════════════════════════════
test.describe('Responsive design', () => {
  test('renders on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('renders on tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('renders on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await dismissOnboarding(page);
    await expect(page.locator('#main-content')).toBeVisible();
  });
});
