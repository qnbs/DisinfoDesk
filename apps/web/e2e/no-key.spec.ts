import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { dismissOnboarding } from './onboarding';
import { waitForVisualReadiness } from './visualReadiness';

/** A new profile has no key. Nothing may end there, and nothing may be sent to an AI provider. */
const AI_HOSTS = /googleapis\.com|api\.x\.ai|api\.anthropic\.com|:11434/;
const TEXTS = {
  'en-US': { notice: 'No AI provider is set up', rules: 'Continue without AI', key: 'Set up key', next: 'Next', by: 'Deterministic catalog assessment', entry: 'Moon', copy: 'Copy', result: 'RESULT OF THE FIXED RULES', notJudged: /^Not assessed\./, model: /AI ANALYSIS|according to the model/i },
  'de-DE': { notice: 'Kein KI-Anbieter eingerichtet', rules: 'Ohne KI fortfahren', key: 'Schlüssel einrichten', next: 'Weiter', by: 'Deterministische Katalogbewertung', entry: 'Mond', copy: 'Kopieren', result: 'ERGEBNIS DER FESTEN REGELN', notJudged: /^Nicht beurteilt\./, model: /KI-ANALYSE|Angabe des Modells/i },
} as const;

/** Records requests of the page and of the service worker, and lets none of them out. */
async function blockAiRequests(page: Page): Promise<string[]> {
  const sent: string[] = [];
  page.context().on('request', (request) => { if (AI_HOSTS.test(request.url())) sent.push(request.url()); });
  await page.context().route(AI_HOSTS, (route) => route.abort());
  return sent;
}

async function expectAccessible(page: Page, selector: string) {
  await waitForVisualReadiness(page);
  const { violations } = await new AxeBuilder({ page }).include(selector).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([]);
}

for (const [locale, viewport, appearance] of [['en-US', { width: 1440, height: 900 }, 'dark'], ['de-DE', { width: 390, height: 844 }, 'light']] as const) {
  const text = TEXTS[locale];

  test.describe(`without a key, ${locale}, ${viewport.width} px`, () => {
    test.use({ locale, viewport });

    test('the fact check goes on with rules, also offline, and keeps the setting', async ({ page, context }) => {
      test.slow();
      const sent = await blockAiRequests(page);
      await page.goto('./#/factcheck');
      await dismissOnboarding(page);
      await page.locator('#main-content input[type="text"]').first().fill(text.entry);
      await page.locator('#main-content button[aria-pressed]').first().click();
      await page.getByRole('button', { name: text.next, exact: true }).click();

      await expect(page.getByRole('heading', { name: text.notice })).toBeVisible();
      await expect(page.getByRole('button', { name: text.key })).toBeVisible();
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);
      await page.getByRole('button', { name: text.rules }).click();
      await expect(page.getByText(text.by).first()).toBeVisible();
      await page.getByRole('button', { name: text.next, exact: true }).click();
      await expect(page.getByText(text.result)).toBeVisible();
      await expect(page.getByText(text.notJudged)).toBeVisible();
      await expect(page.getByText(text.model)).toHaveCount(0);
      await context.setOffline(false);

      // Another entry is asked about again: nothing was switched over.
      await page.goto('./#/archive/t4');
      await expect(page.getByRole('heading', { name: text.notice })).toBeVisible();
      expect(sent).toEqual([]);
    });

    test('the entry analysis offers rules and leads to the key field', async ({ page }) => {
      test.slow();
      const sent = await blockAiRequests(page);
      await page.goto('./#/settings');
      await dismissOnboarding(page);
      await page.locator(`input[name="appearancePreference"][value="${appearance}"]`).check();
      await page.goto('./#/archive/t4');
      await expect(page.getByRole('heading', { name: text.notice })).toBeVisible();
      await expectAccessible(page, 'section[aria-labelledby="analysis"]');
      await page.getByRole('button', { name: text.rules }).click();
      await expect(page.locator('section[aria-labelledby="analysis"]')).toBeFocused();
      await expect(page.getByText(text.by).first()).toBeVisible();
      await expectAccessible(page, 'section[aria-labelledby="analysis"]');
      await page.locator('section[aria-labelledby="analysis"]').getByRole('button', { name: text.key }).click();
      await expect(page).toHaveURL(/#\/settings/);
      await expect(page.locator('#gemini-api-key')).toBeFocused();
      await expect(page.locator('#gemini-api-key')).toBeInViewport();
      expect(sent).toEqual([]);
    });

    test('the chat asks first, answers by rules and shows no asterisks', async ({ page, context }) => {
      test.slow();
      const sent = await blockAiRequests(page);
      await page.goto('./#/settings');
      await dismissOnboarding(page);
      await page.locator(`input[name="appearancePreference"][value="${appearance}"]`).check();
      await page.goto('./#/chat');
      const question = page.locator('#main-content input[type="text"]');
      // The bottom navigation must not cover the input.
      await expect.poll(() => question.evaluate((input) => {
        const { left, top, width, height } = input.getBoundingClientRect();
        return document.elementFromPoint(left + width / 2, top + height / 2) === input;
      })).toBe(true);
      await question.fill(text.entry);
      await question.press('Enter');
      await expect(page.getByRole('heading', { name: text.notice })).toBeVisible();
      await expect(question).toHaveValue(text.entry);
      await expectAccessible(page, '#main-content');
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await context.setOffline(true);
      await page.getByRole('button', { name: text.rules }).click();
      const log = page.getByRole('log');
      await expect(log.getByText('DR_VERITAS_OFFLINE')).toBeVisible();
      await expect(log.locator('strong').first()).toBeVisible();
      await expect(log).not.toContainText('**');
      await expect(log).not.toContainText('--:--:--');
      await expect(log).not.toContainText('DR_VERITAS_AI');
      await expectAccessible(page, '#main-content');
      await context.setOffline(false);
      expect(sent).toEqual([]);
    });

    test('generator and Theory Lab say what is missing and what works without AI', async ({ page }) => {
      test.slow();
      const sent = await blockAiRequests(page);
      await page.goto('./#/satire');
      await dismissOnboarding(page);
      await expect(page.getByRole('heading', { name: text.notice })).toBeVisible();
      await page.getByRole('button', { name: text.rules }).click();
      await expect(page.getByRole('button', { name: text.copy })).toBeVisible();
      await page.goto('./#/editor');
      await expect(page.getByRole('heading', { name: text.notice })).toBeVisible();
      await page.getByRole('button', { name: text.key }).click();
      await expect(page.locator('#gemini-api-key')).toBeFocused();
      expect(sent).toEqual([]);
    });
  });
}
