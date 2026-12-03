import { test, expect } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

/**
 * Integrated browser regression coverage for Dashboard layout ordering (#383):
 * - On desktop (1024px & 1440px), the runtime status summary (Network, AI provider, Key, Catalog, Version)
 *   renders strictly BELOW the Catalog Globe panel with zero overlap or horizontal overflow.
 */
test.describe('Dashboard Status Placement (#383)', () => {
  for (const viewport of [
    { width: 1024, height: 900 },
    { width: 1440, height: 960 },
  ]) {
    test(`renders runtime status summary below the Catalog Globe at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('./');
      await dismissOnboarding(page);

      const globeRegion = page.getByRole('region', { name: /Katalog-Globus|Catalog Globe/i });
      const statusList = page.getByRole('list', { name: /Zustand dieser App|State of this app/i });
      const deckRegion = page.getByRole('region', { name: /Kommandozentrale|Command interface/i });

      await expect(globeRegion).toBeVisible();
      await expect(statusList).toBeVisible();
      await expect(deckRegion).toBeVisible();

      const overflowX = await page.evaluate(() => {
        const scroller = document.querySelector<HTMLElement>('#main-content .overflow-y-auto');
        return (
          document.documentElement.scrollWidth > window.innerWidth ||
          (scroller !== null && scroller.scrollWidth > scroller.clientWidth)
        );
      });
      const globeBox = await globeRegion.boundingBox();
      const statusBox = await statusList.boundingBox();
      const deckBox = await deckRegion.boundingBox();

      expect(globeBox).not.toBeNull();
      expect(statusBox).not.toBeNull();
      expect(deckBox).not.toBeNull();
      expect(statusBox!.y).toBeGreaterThanOrEqual(globeBox!.y + globeBox!.height - 2);
      expect(deckBox!.y).toBeGreaterThanOrEqual(statusBox!.y + statusBox!.height - 2);
      expect(overflowX).toBe(false);
    });
  }
});
