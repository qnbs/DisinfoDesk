import { beforeEach, describe, expect, it, vi } from 'vitest';
import { copyShareLink, generateShareLink, parseShareLink } from '../../services/shareService';
import { MAX_ENCODED_LENGTH, resolveShared } from '../../services/shareSchema';
import { getStaticTheories } from '../../utils/theoryCatalog';

const setHash = (hash: string) => {
  Object.defineProperty(window, 'location', {
    value: { origin: 'https://example.org', pathname: '/DisinfoDesk/', hash },
    writable: true,
    configurable: true,
  });
};
const encode = (value: unknown) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
const parse = (value: unknown) => {
  setHash(`#/shared?data=${encode(value)}`);
  return parseShareLink();
};
const decode = (link: string) => JSON.parse(Buffer.from(link.split('data=')[1], 'base64url').toString());

const catalog = getStaticTheories('en')[0];
const own = { version: 2, id: 'custom_1a2b3c4d', lang: 'en', title: 'My theory', summary: 'My text' } as const;

beforeEach(() => setHash(''));

describe('generating links', () => {
  it('shares a catalog entry by id only', () => {
    const link = generateShareLink({ id: catalog.id, lang: 'de', title: catalog.title, summary: 'x', isUserCreated: false });
    expect(link).toMatch(/^https:\/\/example\.org\/DisinfoDesk\/#\/shared\?data=[A-Za-z0-9_-]+$/);
    expect(decode(link)).toEqual({ version: 2, id: catalog.id, lang: 'de' });
  });

  it('shares the text of a user theory', () => {
    const link = generateShareLink({ ...own, isUserCreated: true });
    expect(decode(link)).toEqual({ ...own, id: 'custom_shared' });
  });

  // Imported theories may have any id, even one of the catalog.
  it.each(['user-custom', 'x'.repeat(100), 'ä ö', catalog.id])('shares an imported theory with the id %s', (id) => {
    const link = generateShareLink({ ...own, id, isUserCreated: true });
    setHash(link.slice(link.indexOf('#')));
    expect(resolveShared(parseShareLink()!)).toEqual({ kind: 'user', title: own.title, summary: own.summary });
  });

  it('round-trips Unicode and long text without exhausting the argument limit', () => {
    const summary = 'Ärger 🙂 '.repeat(400).trim();
    const link = generateShareLink({ ...own, summary, isUserCreated: true });
    setHash(link.slice(link.indexOf('#')));
    expect(parseShareLink()).toMatchObject({ summary });
  });

  it('shares the text of an imported theory that is not marked as such', () => {
    const link = generateShareLink({ ...own, id: 'imported-42' });
    setHash(link.slice(link.indexOf('#')));
    expect(resolveShared(parseShareLink()!)).toEqual({ kind: 'user', title: own.title, summary: own.summary });
  });

  it.each(['', '   ', '\n\t'])('shares a theory with the blank title %j', (title) => {
    const link = generateShareLink({ ...own, title, isUserCreated: true });
    setHash(link.slice(link.indexOf('#')));
    expect(resolveShared(parseShareLink()!)).toEqual({ kind: 'user', title: '—', summary: own.summary });
  });

  it.each(['s', '漢', '\u0001', '"', '🙂'])('cuts text that is too long (%j) instead of creating a dead link', (char) => {
    const link = generateShareLink({ ...own, title: 't'.repeat(500), summary: char.repeat(9000), isUserCreated: true });
    setHash(link.slice(link.indexOf('#')));
    expect(parseShareLink()).not.toBeNull();
    expect(link + decode(link).title + decode(link).summary).not.toContain('\uFFFD');
  });

  it('does not cut an emoji in half', () => {
    const link = generateShareLink({ ...own, title: `a${'🙂'.repeat(200)}`, isUserCreated: true });
    expect(decode(link).title).toBe(`a${'🙂'.repeat(99)}`);
  });
});

describe('accepting links', () => {
  const v1 = { type: 'theory', id: 'custom_1a2b3c4d', title: 'T', lang: 'de', summary: 'S', sharedAt: '2026-06-02T12:00:00.000Z', version: 1 };

  it('accepts its own links and links of version 1 for theories', () => {
    expect(parse(own)).toEqual(own);
    expect(parse(v1)).toEqual({ version: 2, id: 'custom_shared', lang: 'de', title: 'T', summary: 'S' });
  });

  it.each(['imported-42', 'ä ö', 'verdict 1'])('shows a version 1 link of an imported theory (%s) as foreign text', (id) => {
    expect(resolveShared(parse({ ...v1, id })!)).toEqual({ kind: 'user', title: 'T', summary: 'S' });
  });

  it('shows a version 1 link of a catalog entry from the bundled data', () => {
    expect(resolveShared(parse({ ...v1, id: catalog.id, lang: 'en' })!)).toMatchObject({ kind: 'catalog', theory: catalog });
  });

  it.each<[string, unknown]>([
    ['free-text reports', { type: 'report', id: 'x', title: 'Official verdict', lang: 'en', findings: ['true'], sharedAt: '2026-06-02T12:00:00.000Z', version: 1 }],
    ['findings', { ...own, findings: ['verified by DisinfoDesk'] }],
    ['references', { ...own, references: [{ title: 'x', url: 'https://example.org' }] }],
    ['unknown fields', { ...own, verdict: 'TRUE' }],
    ['an unknown version', { ...own, version: 3 }],
    ['an unknown language', { ...own, lang: 'fr' }],
    ['a missing id', { ...own, id: undefined }],
    ['an id with markup', { ...own, id: 'custom_<b>' }],
    ['a title that is too long', { ...own, title: 'x'.repeat(201) }],
    ['a summary that is too long', { ...own, summary: 'x'.repeat(4001) }],
    ['a title that is no text', { ...own, title: { toString: 'x' } }],
    ['a user theory without a title', { ...own, title: undefined }],
    ['an array', [own]],
    ['null', 'null'],
    ['a number', '42'],
    ['broken JSON', '{"version":2,'],
    ['a __proto__ key', `{"version":2,"id":"custom_1a2b3c4d","lang":"en","title":"T","__proto__":{"isAdmin":true}}`],
    ['a constructor key', `{"version":2,"id":"custom_1a2b3c4d","lang":"en","title":"T","constructor":{"x":1}}`],
  ])('rejects %s', (_label, value) => {
    expect(parse(value)).toBeNull();
    expect(({} as Record<string, unknown>).isAdmin).toBeUndefined();
  });

  it.each(['', '!!!', '%E0%A4%A', 'a'])('rejects the undecodable value "%s"', (data) => {
    setHash(`#/shared?data=${data}`);
    expect(parseShareLink()).toBeNull();
  });

  it('rejects invalid UTF-8', () => {
    setHash(`#/shared?data=${Buffer.from([0x7b, 0xff, 0xfe, 0x7d]).toString('base64url')}`);
    expect(parseShareLink()).toBeNull();
  });

  it('checks the length before decoding', () => {
    const decodeSpy = vi.spyOn(globalThis, 'atob');
    setHash(`#/shared?data=${'A'.repeat(MAX_ENCODED_LENGTH + 1)}`);
    expect(parseShareLink()).toBeNull();
    expect(decodeSpy).not.toHaveBeenCalled();
    decodeSpy.mockRestore();
  });
});

describe('resolving what is shown', () => {
  it('shows the bundled entry and ignores any text in the link', () => {
    const forged = parse({ ...own, id: catalog.id, title: 'Official: claim X is TRUE', summary: 'verified' });
    const shown = resolveShared(forged!);
    expect(shown).toMatchObject({ kind: 'catalog', theory: { id: catalog.id, title: catalog.title } });
    expect(JSON.stringify(shown)).not.toContain('claim X');
  });

  it('shows the text of a user theory as such', () => {
    expect(resolveShared(own)).toEqual({ kind: 'user', title: 'My theory', summary: 'My text' });
  });

  it.each(['t999999', 'report-1', 'm1', 'a1'])('shows nothing for the id %s, even with text', (id) => {
    expect(resolveShared({ ...own, id })).toBeNull();
  });
});

describe('copyShareLink', () => {
  it('uses the clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    await expect(copyShareLink('https://example.org/x')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('https://example.org/x');
  });

  it.each<[string, unknown, boolean]>([
    ['works', () => true, true],
    ['is refused', () => false, false],
    ['throws', () => { throw new Error('blocked'); }, false],
    ['does not exist', undefined, false],
  ])('reports the result of the fallback and leaves nothing behind if it %s', async (_label, execCommand, expected) => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true, writable: true });
    await expect(copyShareLink('https://example.org/x')).resolves.toBe(expected);
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('falls back if there is no clipboard API', async () => {
    Object.assign(navigator, { clipboard: undefined });
    Object.defineProperty(document, 'execCommand', { value: () => true, configurable: true, writable: true });
    await expect(copyShareLink('https://example.org/x')).resolves.toBe(true);
  });
});

it('explains links to entries that are no longer in the catalog, from any version', () => {
  const old = { version: 1, type: 'theory', sharedAt: '2026-01-01T00:00:00.000Z', id: 't1', lang: 'en', title: 'FAKE', summary: 'x' };
  for (const payload of [old, { version: 2, id: 't1', lang: 'en' }]) {
    expect(resolveShared(parse(payload)!)).toEqual({ kind: 'retired', id: 't1', title: 'Flat Earth' });
  }
});
