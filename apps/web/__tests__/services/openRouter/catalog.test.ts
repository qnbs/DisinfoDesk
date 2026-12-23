import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPENROUTER_CATALOG_KEY } from '@/config/storageNames';
import { CATALOG_MAX_AGE_MS, filterCatalog, isFresh, loadCatalog, parseCatalog, storedCatalog } from '@/services/openRouter/catalog';

const listed = (id: string, changes: object = {}) => ({
  id,
  name: `Name of ${id}`,
  context_length: 128_000,
  architecture: { output_modalities: ['text'] },
  pricing: { prompt: '0.0000015', completion: '0.000006' },
  supported_parameters: ['structured_outputs'],
  endpoints: ['/api/v1/chat/completions'],
  expiration_date: null,
  ...changes,
});
const FREE = { pricing: { prompt: '0', completion: '0' } };
const answer = (...data: unknown[]) => ({ data });

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('the list of OpenRouter models', () => {
  it('reads prices per million tokens and puts free models first', () => {
    const models = parseCatalog(answer(listed('a/paid'), listed('openrouter/free', FREE), listed('z/free', FREE)));
    expect(models.map(({ id }) => id)).toEqual(['z/free', 'openrouter/free', 'a/paid']);
    expect(models[2]).toMatchObject({ free: false, structured: true, context: 128_000 });
    expect(models[2].input).toBeCloseTo(1.5);
    expect(models[2].output).toBeCloseTo(6);
  });

  it.each([
    ['a fee per request', { pricing: { ...FREE.pricing, request: '0.01' } }],
    ['other prices in some cases', { pricing: { ...FREE.pricing, overrides: [{ prompt: '0.000001' }] } }],
  ])('does not call a model free because of its name (%s)', (_, changes) => {
    expect(parseCatalog(answer(listed('a/b:free', changes)))[0].free).toBe(false);
  });

  it.each([
    ['makes pictures', { architecture: { output_modalities: ['text', 'image'] } }],
    ['chooses the model itself', { pricing: { prompt: '-1', completion: '-1' } }],
    ['has no price', { pricing: undefined }],
    ['has an unreadable price', { pricing: { prompt: 'cheap', completion: '0' } }],
    ['has no chat', { endpoints: ['/api/v1/batch'] }],
    ['has no length', { context_length: null }],
  ])('leaves out a model that %s', (_, changes) => {
    expect(parseCatalog(answer(listed('a/b', changes)))).toEqual([]);
  });

  it('survives damaged entries, duplicates and answers of another form', () => {
    expect(parseCatalog(answer(null, 7, {}, listed('~a/latest'), listed('a/b'), listed('a/b')))).toHaveLength(1);
    for (const other of [null, 'text', {}, { data: 'x' }]) expect(parseCatalog(other)).toEqual([]);
  });

  it.each([
    ['everything', {}, ['z/free', 'a/paid', 'b/plain']],
    ['words in any order', { search: 'PAID name' }, ['a/paid']],
    ['free models', { maxPrice: 0 }, ['z/free']],
    ['a highest price', { maxPrice: 6.5 }, ['z/free', 'a/paid']],
    ['a length', { minContext: 200_000 }, ['b/plain']],
    ['a fixed format', { structured: true }, ['z/free', 'a/paid']],
  ])('is filtered by %s', (_, filter, ids) => {
    const models = parseCatalog(answer(
      listed('a/paid'),
      listed('b/plain', { context_length: 200_000, supported_parameters: [], pricing: { prompt: '0.00001', completion: '0.00003' } }),
      listed('z/free', FREE),
    ));
    const all = { search: '', maxPrice: null, minContext: 0, structured: false };
    expect(filterCatalog(models, { ...all, ...filter }).map(({ id }) => id)).toEqual(ids);
  });

  it('is loaded once for several callers and stored', async () => {
    const request = vi.fn().mockResolvedValue(answer(listed('a/b', { expiration_date: '2027-01-10' })));
    const [first, second] = await Promise.all([loadCatalog(request), loadCatalog(request)]);
    expect(request).toHaveBeenCalledOnce();
    expect(second).toBe(first);
    expect(storedCatalog()).toEqual(first);
    expect(first.models[0].endsOn).toBe('2027-01-10');
  });

  it('keeps the stored list if a new one fails or is empty', async () => {
    const before = await loadCatalog(async () => answer(listed('a/b')));
    await expect(loadCatalog(async () => answer())).rejects.toThrow('PROVIDER_UNAVAILABLE');
    await expect(loadCatalog(() => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
    expect(storedCatalog()).toEqual(before);
  });

  it('does not come back when all data is deleted during the request', async () => {
    const catalog = await loadCatalog(async () => {
      localStorage.clear();
      return answer(listed('a/b'));
    });
    expect(catalog.models).toHaveLength(1);
    expect(localStorage.getItem(OPENROUTER_CATALOG_KEY)).toBeNull();
  });

  it('knows when a list is too old', () => {
    const at = (loadedAt: number) => isFresh({ loadedAt, models: [] }, 1_000_000_000);
    expect(at(1_000_000_000 - CATALOG_MAX_AGE_MS + 1)).toBe(true);
    expect(at(1_000_000_000 - CATALOG_MAX_AGE_MS)).toBe(false);
    expect(at(1_000_000_001)).toBe(false);
  });

  it.each(['', '{', '{"models":[]}', 'null'])('ignores unusable stored content (%s)', (content) => {
    localStorage.setItem(OPENROUTER_CATALOG_KEY, content);
    expect(storedCatalog()).toBeNull();
  });
});
