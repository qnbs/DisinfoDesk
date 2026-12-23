import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_MODELS, GEMINI_IMAGE_MODEL, GEMINI_LIVE_MODEL } from '../config/aiModels';
import { dismissOnboarding } from './onboarding';

/**
 * From a new key to analysis, chat and voice, with the real SDK. Google is answered locally: no key leaves the test
 * and nothing is billed. The answers have the documented form; whether Google accepts the requests only a real key shows.
 */
const KEY = 'AQ.' + 'Ab8_-'.repeat(10);
const MODELS = {
  models: [[DEFAULT_MODELS.gemini, 'Default'], ['gemini-9-test', 'Gemini 9 Test'], ['gemini-9-image', 'Only pictures']]
    .map(([id, displayName]) => ({ name: `models/${id}`, displayName, supportedGenerationMethods: ['generateContent'] })),
};
const ANALYSIS = {
  claims: ['A claim from the test'], fullDescription: 'Description from the test.', originStory: 'Origin.', evidenceFor: 'For.',
  evidenceAgainst: 'Against.', expertView: 'Experts.', uncertainty: 'Open.', evidenceTier: 'INSUFFICIENT',
};
const answer = (text: string, finishReason?: string) => ({ candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason }] });
const event = (data: unknown) => `data: ${JSON.stringify(data)}\r\n\r\n`;

interface GoogleRequest { path: string; key?: string; body: string }

async function answerAsGoogle(page: Page): Promise<GoogleRequest[]> {
  const requests: GoogleRequest[] = [];
  await page.route('**/generativelanguage.googleapis.com/**', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    const { pathname: path } = new URL(request.url());
    requests.push({ path, key: request.headers()['x-goog-api-key'], body: request.postData() ?? '' });
    if (path.endsWith(':streamGenerateContent')) {
      return route.fulfill({ contentType: 'text/event-stream', body: event(answer('First part, ')) + event(answer('second part.', 'STOP')) });
    }
    return route.fulfill({ json: path.endsWith(':generateContent') ? answer(JSON.stringify(ANALYSIS), 'STOP') : MODELS });
  });
  return requests;
}

async function saveKey(page: Page) {
  await page.goto('./#/settings');
  await dismissOnboarding(page);
  await page.locator('#settings-tab-privacy').click();
  await page.getByLabel('Gemini API Key').fill(KEY);
  await page.getByRole('button', { name: 'Save key' }).first().click();
  await expect(page.getByText('API key validated')).toBeVisible();
}

test.use({
  locale: 'en-US',
  serviceWorkers: 'block',
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
});

test.describe('Gemini with a stored key', () => {
  test('lists models, creates an analysis and streams a chat answer', async ({ page }) => {
    test.slow();
    const requests = await answerAsGoogle(page);
    await saveKey(page);

    await page.locator('#settings-tab-intelligence').click();
    const others = page.getByLabel('Other models that your key or installation offers');
    await expect(others.locator('option')).toContainText(['Gemini 9 Test (gemini-9-test)']);
    await expect(others.locator('option[value="gemini-9-image"]')).toHaveCount(0);

    await page.goto('./#/archive/t4');
    await page.getByRole('button', { name: 'Create analysis' }).click();
    await expect(page.getByText('Description from the test.')).toBeVisible();
    await expect(page.getByText('A claim from the test')).toBeVisible();

    await page.goto('./#/chat');
    await page.locator('#chat-input-field').fill('Is this true?');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('First part, second part.')).toBeVisible();

    const generated = requests.filter(({ path }) => path.includes('enerateContent'));
    expect(generated.map(({ path }) => path)).toEqual([
      `/v1beta/models/${DEFAULT_MODELS.gemini}:generateContent`,
      `/v1beta/models/${DEFAULT_MODELS.gemini}:streamGenerateContent`,
    ]);
    expect(generated[1].body).toContain('Is this true?');
    expect(new Set(requests.map(({ key }) => key))).toEqual(new Set([KEY]));
  });

  test('voice mode sends the microphone, stays open after an answer and stops', async ({ page }) => {
    test.slow();
    await answerAsGoogle(page);
    const sent: { setup?: { model: string }; realtimeInput?: { audio?: { mimeType: string; data: string } } }[] = [];
    await page.routeWebSocket(/^wss:\/\/generativelanguage\.googleapis\.com\//, (socket) => {
      // Google sends JSON in binary frames.
      const send = (message: unknown) => socket.send(Buffer.from(JSON.stringify(message)));
      socket.onMessage((data) => {
        const message = JSON.parse(String(data));
        sent.push(message);
        if (message.setup) send({ setupComplete: {} });
        else if (sent.length === 2) {
          const silence = Buffer.alloc(48_000).toString('base64');
          send({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: 'audio/pcm;rate=24000', data: silence } }] } } });
        }
      });
    });
    await saveKey(page);
    await page.goto('./#/chat');
    await page.getByRole('button', { name: 'Start voice mode' }).click();
    const stop = page.getByRole('button', { name: 'Terminate connection' });
    await expect(stop).toBeVisible();
    await expect.poll(() => sent.length).toBeGreaterThan(3);
    expect(sent[0].setup?.model).toBe(`models/${GEMINI_LIVE_MODEL}`);
    expect(sent[1].realtimeInput?.audio?.mimeType).toBe('audio/pcm;rate=16000');
    expect(sent[1].realtimeInput?.audio?.data.length).toBeGreaterThan(1000);
    await stop.click();
    await expect(page.locator('#chat-input-field')).toBeVisible();
    const count = sent.length;
    await page.waitForTimeout(700);
    expect(sent.length).toBe(count);
  });

  // Google's price list names no search and no pictures for the free quota; the exact refusal is an assumption.
  test('a free key gets an analysis without a search, and the reason for everything else', async ({ page }) => {
    test.slow();
    await answerAsGoogle(page);
    const refusal = { status: 429, json: { error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'You exceeded your current quota' } } };
    await page.route('**/generativelanguage.googleapis.com/**:generateContent*', (route) => {
      const { tools, contents } = route.request().postDataJSON() ?? {};
      return tools || !contents || route.request().url().includes(GEMINI_IMAGE_MODEL)
        ? route.fulfill(refusal) : route.fallback();
    });
    await page.routeWebSocket(/^wss:\/\/generativelanguage\.googleapis\.com\//, (socket) => {
      socket.onMessage(() => void socket.close({ code: 1011, reason: 'You exceeded your current quota' }));
    });
    await saveKey(page);
    const reason = page.getByText('The quota of your API key is used up', { exact: false }).first();

    await page.goto('./#/archive/t4');
    await page.getByRole('button', { name: 'Create analysis' }).click();
    await expect(page.getByText('Description from the test.')).toBeVisible();
    await expect(page.getByText('The model has not looked anything up.', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'Create a picture with AI' }).click();
    await expect(reason).toBeVisible();

    await page.goto('./#/chat');
    await page.reload();
    await page.getByRole('button', { name: 'Start voice mode' }).click();
    await expect(reason).toBeVisible();
    await expect(page.locator('#chat-input-field')).toBeVisible();
  });
});
