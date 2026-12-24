import { describe, expect, it } from 'vitest';
import { ExportReadError, MAX_EXPORT_BYTES, parseExport, readExportFile } from '@/services/exportReader';

const meta = { app: 'DisinfoDesk_Vault', version: 4, timestamp: 1_700_000_000_000 };
const record = { id: 'r1', title: 'T', timestamp: 5 };
const own = { id: 'custom_1', title: 'Mine', shortDescription: 'Text', category: 'C', dangerLevel: 'D', tags: [], isUserCreated: true, whyItSpreadsEn: 'Because' };

function problemOf(value: unknown): string {
  try {
    parseExport(typeof value === 'string' ? value : JSON.stringify(value));
  } catch (error) {
    return error instanceof ExportReadError ? error.problem : 'other';
  }
  return 'none';
}

/** The way redux-persist stores a partition: each field is JSON inside JSON. */
const theoryData = (de: unknown[], favorites: unknown) => ({
  key: 'persist:theory_data',
  value: JSON.stringify({
    favorites: JSON.stringify(favorites),
    entitiesDe: JSON.stringify({ ids: [], entities: Object.fromEntries(de.map((entry, index) => [`e${index}`, entry])) }),
  }),
});

describe('reading an export (#209)', () => {
  it('names the problem of a file that is no export', () => {
    expect(problemOf('{"meta":')).toBe('NOT_JSON');
    expect(problemOf([])).toBe('NOT_AN_EXPORT');
    expect(problemOf({ schemaVersion: '2', de: [own] })).toBe('NOT_AN_EXPORT');
    expect(problemOf({ meta: { ...meta, app: 'Other' } })).toBe('NOT_AN_EXPORT');
    expect(problemOf({ meta: { ...meta, version: 5 } })).toBe('NEWER_VERSION');
    expect(problemOf({ meta })).toBe('none');
  });

  it('does not read a file that is too large', async () => {
    const file = new File(['{}'], 'export.json');
    Object.defineProperty(file, 'size', { value: MAX_EXPORT_BYTES + 1 });
    await expect(readExportFile(file)).rejects.toMatchObject({ problem: 'TOO_LARGE' });
  });

  it('keeps readable records with all their fields, counts the others and drops the old expiry date', () => {
    const content = parseExport(JSON.stringify({
      meta,
      analyses: [{ ...record, language: 'en', notes: 'N', expiresAt: 1, data: { fullDescription: 'F', category: 'X' } }, { ...record, language: 'fr', data: {} }, null],
      chats: [{ ...record, messages: [{ role: 'user', text: 'Hi', origin: 'x' }] }, { ...record, messages: 'no' }],
      satires: [{ ...record, content: 5 }],
    }));
    expect(content.analyses).toHaveLength(1);
    expect(content.analyses[0]).toMatchObject({ notes: 'N', data: { fullDescription: 'F', category: 'X', sources: [] } });
    expect(content.analyses[0]).not.toHaveProperty('expiresAt');
    expect(content.chats).toHaveLength(1);
    expect(content.unreadable).toBe(4);
    expect(content.savedAt).toBe(meta.timestamp);
  });

  it('takes own entries and favorites, but no entry of the catalog and no settings', () => {
    const settings = [{ key: 'persist:root_settings', value: 'secret' }, theoryData([own, { ...own, id: 't4', isUserCreated: undefined }, { id: 'broken', isUserCreated: true }], ['t4'])];
    const content = parseExport(JSON.stringify({ meta, settings }));
    expect(content.ownDe).toEqual([own]);
    expect(content.ownEn).toEqual([]);
    expect(content.favorites).toEqual(['t4']);
    expect(content.unreadable).toBe(1);
    expect(JSON.stringify(content)).not.toContain('secret');
  });

  it('leaves out a day that does not exist', () => {
    for (const timestamp of [9e15, -1, 'yesterday']) expect(parseExport(JSON.stringify({ meta: { ...meta, timestamp } })).savedAt).toBeNull();
    expect(parseExport(`{"meta":{"app":"DisinfoDesk_Vault","version":4,"timestamp":1e999}}`).savedAt).toBeNull();
  });

  it('survives a damaged saved state', () => {
    expect(parseExport(JSON.stringify({ meta, settings: [{ key: 'persist:theory_data', value: '{' }] }))).toMatchObject({ ownDe: [], favorites: [] });
    expect(parseExport(JSON.stringify({ meta, settings: [theoryData([], 'no list')] })).favorites).toEqual([]);
  });
});
