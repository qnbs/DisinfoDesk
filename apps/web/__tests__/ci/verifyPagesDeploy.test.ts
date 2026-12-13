// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  extractExpectedAssetPaths,
  extractStartupAssetUrls,
  validatePayload,
  verifyPagesDeployment,
} from '../../../../scripts/ci/verify-pages-deploy.mjs';

const BASE_URL = 'https://qnbs.github.io/DisinfoDesk/';
const SAMPLE_HTML = `<!DOCTYPE html>
<html lang="de"><head>
  <script src="/DisinfoDesk/assets/theme-bootstrap.js"></script>
  <script type="module" crossorigin src="/DisinfoDesk/assets/index-abc.js"></script>
  <link rel="modulepreload" crossorigin href="/DisinfoDesk/assets/models-xyz.js">
  <link rel="stylesheet" crossorigin href="/DisinfoDesk/assets/index-css.css">
  <link rel="icon" href="/DisinfoDesk/icons/favicon.svg">
</head><body><div id="root"></div></body></html>`;

function makeResponse(body: string, status = 200, etag = '"ok-1"'): Response {
  return new Response(body, { status, headers: { etag } });
}

describe('verify-pages-deploy (#516)', () => {
  it('extracts same-origin startup scripts, modulepreloads, stylesheets, and sw.js', () => {
    const urls = extractStartupAssetUrls(SAMPLE_HTML, BASE_URL);
    expect(urls).toEqual([
      'https://qnbs.github.io/DisinfoDesk/assets/theme-bootstrap.js',
      'https://qnbs.github.io/DisinfoDesk/assets/index-abc.js',
      'https://qnbs.github.io/DisinfoDesk/assets/models-xyz.js',
      'https://qnbs.github.io/DisinfoDesk/assets/index-css.css',
      'https://qnbs.github.io/DisinfoDesk/sw.js',
    ]);
  });

  it('rejects 0-byte payloads and HTML error pages disguised as JS/CSS assets (including comment-prefixed HTML)', () => {
    expect(validatePayload(`${BASE_URL}assets/models-xyz.js`, '', 'asset')).toContain('0-byte');
    expect(validatePayload(`${BASE_URL}assets/models-xyz.js`, '<!DOCTYPE html><html></html>', 'asset')).toContain('HTML error');
    expect(
      validatePayload(`${BASE_URL}assets/models-xyz.js`, '<!-- CDN error -->\n<!DOCTYPE html><html>Unavailable</html>', 'asset'),
    ).toContain('HTML error');
    expect(validatePayload(`${BASE_URL}assets/models-xyz.js`, '/* license comment */\nexport const t = 1;', 'asset')).toBeNull();
    expect(validatePayload(BASE_URL, '<html><body>missing root</body></html>', 'html')).toContain('#root');
    expect(validatePayload(`${BASE_URL}assets/models-xyz.js`, 'export const t = 1;', 'asset')).toBeNull();
  });

  it('fails closed when a deployed startup chunk returns HTTP 200 with 0 bytes', async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url === BASE_URL) return makeResponse(SAMPLE_HTML);
      if (url.endsWith('models-xyz.js')) return makeResponse('', 200, '"6b1ef8b2-0"');
      return makeResponse('/* ok */');
    });

    const receipt = await verifyPagesDeployment({
      url: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      retries: 2,
      delayMs: 0,
      waitImpl: async () => undefined,
    });

    expect(receipt.ok).toBe(false);
    expect(receipt.attempt).toBe(2);
    expect(receipt.failures).toEqual([
      expect.objectContaining({
        url: 'https://qnbs.github.io/DisinfoDesk/assets/models-xyz.js',
        status: 200,
        bytes: 0,
        etag: '"6b1ef8b2-0"',
      }),
    ]);
  });

  it('recovers across retries when a transient 0-byte CDN response clears', async () => {
    let modelsCalls = 0;
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url === BASE_URL) return makeResponse(SAMPLE_HTML);
      if (url.endsWith('models-xyz.js')) {
        modelsCalls += 1;
        return modelsCalls === 1 ? makeResponse('', 200, '"6b1ef8b2-0"') : makeResponse('export const t = 1;', 200, '"ok-900"');
      }
      return makeResponse('/* ok */');
    });

    const receipt = await verifyPagesDeployment({
      url: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      retries: 3,
      delayMs: 0,
      waitImpl: async () => undefined,
    });

    expect(receipt.ok).toBe(true);
    expect(receipt.attempt).toBe(2);
    expect(receipt.checkedAssets).toBe(6);
    expect(receipt.failures).toEqual([]);
  });

  it('retries when response body consumption fails mid-stream and succeeds on recovery', async () => {
    let modelsCalls = 0;
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url === BASE_URL) return makeResponse(SAMPLE_HTML);
      if (url.endsWith('models-xyz.js')) {
        modelsCalls += 1;
        if (modelsCalls === 1) {
          return {
            status: 200,
            headers: new Headers({ etag: '"stream-reset"' }),
            text: () => Promise.reject(new Error('Premature close')),
          } as unknown as Response;
        }
        return makeResponse('export const t = 1;', 200, '"ok-900"');
      }
      return makeResponse('/* ok */');
    });

    const receipt = await verifyPagesDeployment({
      url: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      retries: 3,
      delayMs: 0,
      waitImpl: async () => undefined,
    });

    expect(receipt.ok).toBe(true);
    expect(receipt.attempt).toBe(2);
    expect(receipt.failures).toEqual([]);
  });

  it('exhausts retries and returns a structured receipt when body streaming keeps failing', async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url === BASE_URL) return makeResponse(SAMPLE_HTML);
      if (url.endsWith('models-xyz.js')) {
        return {
          status: 200,
          headers: new Headers({ etag: '"stream-reset"' }),
          text: () => Promise.reject(new Error('Premature close')),
        } as unknown as Response;
      }
      return makeResponse('/* ok */');
    });

    const receipt = await verifyPagesDeployment({
      url: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      retries: 3,
      delayMs: 0,
      waitImpl: async () => undefined,
    });

    expect(receipt.ok).toBe(false);
    expect(receipt.attempt).toBe(3);
    expect(receipt.failures).toEqual([
      expect.objectContaining({
        url: 'https://qnbs.github.io/DisinfoDesk/assets/models-xyz.js',
        status: 200,
        bytes: 0,
        etag: '"stream-reset"',
        error: 'Body read error: Premature close',
      }),
    ]);
  });

  it('retries stale CDN HTML until expected deployment assets appear and verifies the new build', async () => {
    const staleHtml = SAMPLE_HTML.replace('index-abc.js', 'index-old.js');
    const expectedAssets = extractExpectedAssetPaths(SAMPLE_HTML);
    let htmlCalls = 0;

    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url === BASE_URL) {
        htmlCalls += 1;
        return makeResponse(htmlCalls === 1 ? staleHtml : SAMPLE_HTML);
      }
      return makeResponse('/* ok */');
    });

    const receipt = await verifyPagesDeployment({
      url: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      expectedAssets,
      retries: 3,
      delayMs: 0,
      waitImpl: async () => undefined,
    });

    expect(receipt.ok).toBe(true);
    expect(receipt.attempt).toBe(2);
    expect(receipt.failures).toEqual([]);
  });

  it('fails closed when CDN continues serving an older deployment build past retry limit', async () => {
    const staleHtml = SAMPLE_HTML.replace('index-abc.js', 'index-old.js');
    const expectedAssets = extractExpectedAssetPaths(SAMPLE_HTML);

    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url === BASE_URL) return makeResponse(staleHtml);
      return makeResponse('/* ok */');
    });

    const receipt = await verifyPagesDeployment({
      url: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      expectedAssets,
      retries: 2,
      delayMs: 0,
      waitImpl: async () => undefined,
    });

    expect(receipt.ok).toBe(false);
    expect(receipt.attempt).toBe(2);
    expect(receipt.failures).toEqual([
      expect.objectContaining({
        error: expect.stringContaining('index-abc.js'),
      }),
    ]);
  });
});
