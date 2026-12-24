import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockAiProviderRoutes } from './aiMocks';
import { dismissOnboarding } from './onboarding';
import { waitForVisualReadiness } from './visualReadiness';

test.beforeEach(async ({ page }) => {
  await mockAiProviderRoutes(page);
});

/** Automated WCAG 2.x checks are scoped to route content; manual conformance review remains separate. */
async function expectNoA11yViolations(page: Page, selector = '#main-content'): Promise<void> {
  await waitForVisualReadiness(page);
  const results = await new AxeBuilder({ page })
    .include(selector)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  if (results.violations.length > 0) {
    const summary = results.violations
      .map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} node(s)`)
      .join('\n');
    expect(results.violations, `axe violations:\n${summary}`).toEqual([]);
  }
}

type Language = 'de' | 'en';

const primaryRoutes = [
  { name: 'dashboard', path: '#/', heading: { de: 'Lagebericht', en: 'Situation Report' } },
  { name: 'theory archive', path: '#/archive', heading: { de: 'Das Archiv', en: 'The Archive' } },
  { name: 'editor', path: '#/editor', heading: { de: 'NEUE THEORIE', en: 'NEW THEORY' } },
  { name: 'media culture', path: '#/media', heading: { de: 'Fiktionen der Wahrheit', en: 'Fictions of Truth' } },
  { name: 'online format', path: '#/media/formats/the-why-files', heading: { de: 'The Why Files', en: 'The Why Files' } },
  { name: 'author library', path: '#/authors', heading: { de: 'Autoren-Bibliothek', en: 'Author Library' } },
  { name: 'dangerous narratives', path: '#/dangerous', heading: { de: 'Folgenreiche Erzählungen', en: 'Consequential narratives' } },
  { name: 'virality simulator', path: '#/virality', heading: { de: 'VIRALE MECHANIK', en: 'VIRAL MECHANICS' } },
  { name: 'chat', path: '#/chat', heading: { de: 'NEURALER UPLINK', en: 'NEURAL UPLINK' } },
  { name: 'generator', path: '#/satire', heading: { de: 'REALITÄTS-ENGINE', en: 'REALITY ENGINE' } },
  { name: 'vault', path: '#/database', heading: { de: 'Der Tresor', en: 'The Vault' } },
  { name: 'settings', path: '#/settings', heading: { de: 'SYSTEMKONFIG', en: 'SYSTEM CONFIG' } },
  { name: 'help', path: '#/help', heading: { de: 'SYSTEM-WISSENSDATENBANK', en: 'SYSTEM KNOWLEDGE BASE' } },
  { name: 'saved analyses', path: '#/analyses', heading: { de: 'Meine Analysen', en: 'My Analyses' } },
  { name: 'fact check', path: '#/factcheck', heading: { de: 'Faktencheck-Assistent', en: 'Fact-Check Wizard' } },
  { name: 'privacy', path: '#/privacy', heading: { de: 'Datenschutz & Nutzungsbedingungen', en: 'Privacy Policy & Terms of Use' } },
] as const;

const languages: readonly Language[] = ['de', 'en'];
const appearances = ['dark', 'light'] as const;
const viewports = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: '320px mobile', width: 320, height: 800 },
] as const;
const languageViewports = languages.flatMap((language) =>
  viewports.map((viewport) => ({ language, viewport })),
);
const accessibilityCases = primaryRoutes.flatMap((route) =>
  languageViewports.flatMap(({ language, viewport }) =>
    appearances.map((appearance) => ({ route, language, viewport, appearance })),
  ),
);

async function dismissOnboardingInLanguage(page: Page, language: Language): Promise<void> {
  await page.locator('.cursor-wait').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});

  const dialog = page.locator('[role="dialog"]');
  await dialog.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  if (await dialog.isVisible()) {
    await dialog.locator(`button[lang="${language}"]`).click();
  }

  await dismissOnboarding(page);
  await expect(page.locator('html')).toHaveAttribute('lang', language);
}

test.describe('Accessibility (axe-core)', () => {
  for (const { route, language, viewport, appearance } of accessibilityCases) {
    test(`${route.name} has no axe-detected WCAG 2.2 A/AA violations (${language}, ${viewport.name}, ${appearance})`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(route.path);
      await dismissOnboardingInLanguage(page, language);

      if (appearance === 'light') {
        await page.goto('#/settings');
        const lightPreference = page.locator('input[name="appearancePreference"][value="light"]');
        await lightPreference.waitFor({ state: 'visible' });
        await lightPreference.check();
        await expect(page.locator('html')).toHaveAttribute('data-appearance', 'light');
        await page.goto(route.path);
      }

      const mainContent = page.locator('#main-content');
      const routeHeading = mainContent.getByRole('heading', { level: 1, name: route.heading[language], exact: true });
      const routeScrollContainer = mainContent.locator(':scope > div.overflow-y-auto');
      await expect(routeHeading).toBeVisible();
      await expect(mainContent).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance);
      await expectNoA11yViolations(page);

      if (viewport.width === 320) {
        await expect(routeScrollContainer).toBeVisible();
        await expect.poll(() => routeScrollContainer.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      }
    });
  }
});
