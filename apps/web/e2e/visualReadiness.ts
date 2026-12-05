import type { Page } from '@playwright/test';

/** Wait for the settled palette while keeping continuously animated elements in their real state. */
export async function waitForVisualReadiness(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const finiteAnimations = document.getAnimations().filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return timing && Number.isFinite(timing.endTime) && (animation.pending || animation.playState === 'running');
    });
    await Promise.all(finiteAnimations.map((animation) => animation.finished.catch(() => undefined)));
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}
