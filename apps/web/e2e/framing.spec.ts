/** GitHub Pages sends no frame-ancestors, so the app itself refuses to run in a frame (F-14, #217). */
import { expect, test } from '@playwright/test';
import { dismissOnboarding } from './onboarding';

/** Another project on the shared origin. Frames of other origins are covered by the unit test. */
const parent = (baseURL: string) => new URL('/other-project/', baseURL).href;

test.beforeEach(async ({ page, baseURL }) => {
  await page.route(parent(baseURL!), (route) => route.fulfill({
    contentType: 'text/html', body: `<!doctype html><iframe title="app" src="${baseURL}#/settings" width="900" height="700"></iframe>`,
  }));
});

test('inside a foreign page there is nothing to click but the way out', async ({ page, baseURL }) => {
  await page.goto(parent(baseURL!));
  const app = page.frameLocator('iframe');
  await expect(app.getByRole('alert')).toContainText(/fremde Seite|another page/);
  await expect(app.locator('#main-content')).toHaveCount(0);
  await expect(app.locator('button, input')).toHaveCount(0);
  await expect(app.getByRole('link', { name: /eigenem Tab|its own tab/ })).toHaveAttribute('href', `${baseURL}#/settings`);
});

test('in its own tab the app runs', async ({ page, baseURL }) => {
  await page.goto(baseURL!);
  await dismissOnboarding(page);
  await expect(page.locator('#main-content')).toBeVisible();
});
