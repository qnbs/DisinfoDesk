import { beforeEach, describe, expect, it, vi } from 'vitest';

const { clearAll, destroyKey, destroyKeys } = vi.hoisted(() => ({ clearAll: vi.fn(), destroyKey: vi.fn(), destroyKeys: vi.fn() }));
vi.mock('../../services/dbService', () => ({ dbService: { clearAll, destroyKey } }));
vi.mock('../../services/secureApiKeyService', () => ({ secureApiKeyService: { destroy: destroyKeys } }));
import { clearTabItems, deleteAllData, renameStoredItems } from '../../services/localData';

const own = new URL(import.meta.env.BASE_URL, window.location.href).href;
const ownError = { message: 'x', url: `${own}?x=1#/archive` };
const foreignError = { message: 'y', url: 'https://example.org/other-project/' };
/** Object.keys does not list items with such names, so `stored` does not show them. */
const INHERITED = ['constructor', 'toString', 'hasOwnProperty'];
const stored = (storage: Storage) => Object.fromEntries(Object.keys(storage).map((name) => [name, storage.getItem(name)]));

/** Cache API with the entries of two projects on one origin. */
function fakeCaches(content: Record<string, string[]>) {
  const entries = new Map(Object.entries(content).map(([name, urls]) => [name, new Set(urls)]));
  vi.stubGlobal('caches', {
    keys: async () => [...entries.keys()],
    delete: async (name: string) => entries.delete(name),
    open: async (name: string) => ({
      keys: async () => [...entries.get(name)!].map((url) => ({ url })),
      delete: async ({ url }: { url: string }) => entries.get(name)!.delete(url),
    }),
  });
  return () => Object.fromEntries([...entries].map(([name, urls]) => [name, [...urls]]));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe('renaming after an update', () => {
  it('keeps the values and leaves other projects alone', () => {
    localStorage.setItem('disinfodesk_last_seen_version', '2.0.2');
    localStorage.setItem('dd_cost_lifetime', '{"totalCostUSD":1}');
    localStorage.setItem('other-project', 'x');
    renameStoredItems();
    expect(stored(localStorage)).toEqual({
      'disinfodesk:last-seen-version': '2.0.2', 'disinfodesk:cost-lifetime': '{"totalCostUSD":1}', 'other-project': 'x',
    });
  });

  it('does not overwrite newer values', () => {
    localStorage.setItem('disinfodesk_last_seen_version', 'old');
    localStorage.setItem('disinfodesk:last-seen-version', 'new');
    renameStoredItems();
    expect(stored(localStorage)).toEqual({ 'disinfodesk:last-seen-version': 'new' });
  });

  it('removes our error log, but only our entries', () => {
    localStorage.setItem('error_logs', JSON.stringify([ownError]));
    renameStoredItems();
    expect(localStorage.getItem('error_logs')).toBeNull();

    localStorage.setItem('error_logs', JSON.stringify([ownError, foreignError]));
    renameStoredItems();
    expect(JSON.parse(localStorage.getItem('error_logs')!)).toEqual([foreignError]);
  });

  it.each(['not json', '{"a":1}', 'null', JSON.stringify([foreignError])])('does not touch an error log that is not ours: %s', (value) => {
    localStorage.setItem('error_logs', value);
    renameStoredItems();
    expect(localStorage.getItem('error_logs')).toBe(value);
  });

  it('does not prevent the start if storage is blocked', () => {
    expect(() => renameStoredItems(() => { throw new DOMException('blocked', 'SecurityError'); })).not.toThrow();
  });
});

describe('deleting everything', () => {
  it('clears only our items of this tab when another tab deleted everything', () => {
    sessionStorage.setItem('disinfodesk:x', '1');
    sessionStorage.setItem('other-project', 'keep');
    localStorage.setItem('disinfodesk:x', '1');
    clearTabItems();
    expect(stored(sessionStorage)).toEqual({ 'other-project': 'keep' });
    expect(stored(localStorage)).toEqual({ 'disinfodesk:x': '1' });
  });

  it('deletes vault, keys, settings, costs and caches, and nothing of other projects', async () => {
    for (const storage of [localStorage, sessionStorage]) {
      storage.setItem('disinfodesk:x', '1');
      storage.setItem('dd_cost_lifetime', '1');
      storage.setItem('other-project', 'keep');
      for (const name of INHERITED) storage.setItem(name, 'keep');
    }
    localStorage.setItem('disinfodesk:appearance-preference', 'light');
    localStorage.setItem('error_logs', JSON.stringify([ownError, foreignError]));
    const remaining = fakeCaches({
      'disinfodesk-images': [`${own}a.png`],
      [`workbox-precache-v2-${own}`]: [`${own}index.html`],
      'workbox-precache-v2-https://example.org/other-project/': ['https://example.org/other-project/index.html'],
      'images-cache': [`${own}icons/old.png`, `${own}assets/x.png`, 'https://example.org/other-project/b.png'],
    });

    await expect(deleteAllData()).resolves.toEqual([]);
    for (const step of [clearAll, destroyKey, destroyKeys]) expect(step).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('disinfodesk:appearance-preference')).toBeNull();
    expect(stored(localStorage)).toEqual({ 'other-project': 'keep', error_logs: JSON.stringify([foreignError]) });
    expect(stored(sessionStorage)).toEqual({ 'other-project': 'keep' });
    for (const storage of [localStorage, sessionStorage]) {
      expect(INHERITED.map((name) => storage.getItem(name))).toEqual(INHERITED.map(() => 'keep'));
    }
    expect(remaining()).toEqual({
      'workbox-precache-v2-https://example.org/other-project/': ['https://example.org/other-project/index.html'],
      'images-cache': ['https://example.org/other-project/b.png'],
    });
  });

  // Several projects of one account share an origin on GitHub Pages.
  // They were stored under the addresses of Hugging Face, so the address of the app says nothing about them.
  // The second name is the default of the library and shared by every project that uses it.
  it.each(['transformers-models', 'transformers-cache'])('removes the AI models of earlier versions from %s, and no others', async (name) => {
    const hub = 'https://huggingface.co/';
    const ours = ['Xenova/Phi-3-mini-4k-instruct', 'Xenova/distilbart-cnn-6-6', 'Xenova/distilbert-base-uncased-finetuned-sst-2-english'];
    const foreign = [
      `${hub}Xenova/distilbart-cnn-12-6/resolve/main/config.json`,
      `${hub}Xenova/distilbart-cnn-6-6-other/resolve/main/config.json`,
      `${hub}someone/Xenova/distilbart-cnn-6-6/resolve/main/config.json`,
      'https://example.org/Xenova/distilbart-cnn-6-6/resolve/main/config.json',
    ];
    const remaining = fakeCaches({ [name]: [...ours.map((id) => `${hub}${id}/resolve/main/onnx/model.onnx`), ...foreign] });
    await expect(deleteAllData()).resolves.toEqual([]);
    expect(remaining()).toEqual({ [name]: foreign });
  });

  it.each([
    ['below the root', '/DisinfoDesk/', ['/Sibling/', '/DisinfoDeskOther/']],
    ['at the root of the origin', '/', ['/Sibling/', '/DisinfoDesk/']],
  ])('%s, leaves other projects on the same origin alone', async (_where, base, others) => {
    vi.stubEnv('BASE_URL', base);
    const at = (path: string) => new URL(path, window.location.href).href;
    const errors = (folder: string) => [{ url: at(`${folder}#/x`) }, { url: at(`${folder}index.html?y=1#/x`) }];
    const images = (folder: string) => [at(`${folder}icons/a.png`), at(`${folder}assets/b.png`)];
    const precache = (folder: string) => [`workbox-precache-v2-${at(folder)}`, [at(`${folder}index.html`)]] as const;

    localStorage.setItem('error_logs', JSON.stringify([base, ...others].flatMap(errors)));
    const remaining = fakeCaches({
      'images-cache': [base, ...others].flatMap(images),
      ...Object.fromEntries([base, ...others].map(precache)),
    });
    await expect(deleteAllData()).resolves.toEqual([]);
    expect(JSON.parse(localStorage.getItem('error_logs')!)).toEqual(others.flatMap(errors));
    expect(remaining()).toEqual({ 'images-cache': others.flatMap(images), ...Object.fromEntries(others.map(precache)) });
    vi.unstubAllEnvs();
  });

  it('removes our entries even if others have no address, or none that is a text', async () => {
    const others = [null, {}, { url: 7 }, { url: null }, foreignError];
    localStorage.setItem('error_logs', JSON.stringify([ownError, ...others]));
    renameStoredItems();
    expect(JSON.parse(localStorage.getItem('error_logs')!)).toEqual(others);
  });

  it('deletes nothing else if the vault cannot be cleared', async () => {
    clearAll.mockRejectedValueOnce(new Error('blocked'));
    localStorage.setItem('disinfodesk:x', '1');
    await expect(deleteAllData()).rejects.toThrow('blocked');
    expect(destroyKeys).not.toHaveBeenCalled();
    expect(localStorage.getItem('disinfodesk:x')).toBe('1');
  });

  it('names the parts that could not be deleted and deletes the others', async () => {
    destroyKeys.mockRejectedValueOnce(new Error('blocked'));
    localStorage.setItem('disinfodesk:x', '1');
    await expect(deleteAllData()).resolves.toEqual(['apiKeys']);
    expect(destroyKey).toHaveBeenCalled();
    expect(localStorage.getItem('disinfodesk:x')).toBeNull();
  });

  it('works without a Cache API', async () => {
    vi.stubGlobal('caches', undefined);
    Reflect.deleteProperty(globalThis, 'caches');
    await expect(deleteAllData()).resolves.toEqual([]);
  });
});
