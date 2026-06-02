import type { Page, Route } from '@playwright/test';

const MOCK_ANALYSIS_JSON = JSON.stringify({
  fullDescription: 'E2E mock analysis body for deterministic tests.',
  originStory: 'Mock origin',
  debunking: 'Mock debunking',
  scientificConsensus: 'Mock consensus',
  sources: ['Mock Source A'],
});

const MOCK_SATIRE_JSON = JSON.stringify({
  title: 'Mock Satire Title',
  content: 'Mock satire content for E2E.',
});

const MOCK_CHAT_BODY = JSON.stringify({
  candidates: [{ content: { parts: [{ text: 'Mock AI response for E2E.' }] } }],
});

/**
 * Stub outbound AI provider calls so E2E never hits live APIs or requires keys.
 */
export async function mockAiProviderRoutes(page: Page): Promise<void> {
  const fulfillJson = async (route: Route, body: string, status = 200) => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body,
    });
  };

  await page.route('**/generativelanguage.googleapis.com/**', async (route) => {
    const url = route.request().url();
    if (url.includes('streamGenerateContent') || url.includes(':generateContent')) {
      await fulfillJson(route, MOCK_CHAT_BODY);
      return;
    }
    await fulfillJson(route, MOCK_ANALYSIS_JSON);
  });

  await page.route('**/api.x.ai/**', async (route) => {
    await fulfillJson(
      route,
      JSON.stringify({
        choices: [{ message: { content: MOCK_ANALYSIS_JSON } }],
      })
    );
  });

  await page.route('**/api.anthropic.com/**', async (route) => {
    await fulfillJson(
      route,
      JSON.stringify({
        content: [{ type: 'text', text: MOCK_SATIRE_JSON }],
      })
    );
  });

  await page.route(/\/api\/(chat|generate)/, async (route) => {
    if (route.request().url().includes('localhost') || route.request().url().includes('127.0.0.1')) {
      await fulfillJson(
        route,
        JSON.stringify({
          message: { content: MOCK_SATIRE_JSON },
        })
      );
    } else {
      await route.continue();
    }
  });
}
