// @vitest-environment node
/** An export can be read back in without loss and without touching what is there (#209), against a real IndexedDB. */
import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DatabaseService } from '@/services/db/databaseService';
import { DB_VERSION } from '@/services/db/constants';
import { parseExport } from '@/services/exportReader';

const analysis = (id: string, notes: string) => ({ id, title: 'T', timestamp: 7, language: 'en' as const, notes, data: { fullDescription: 'F', originStory: '', debunking: '', scientificConsensus: '', sources: [] } });
const satire = { id: 's1', title: 'S', timestamp: 8, content: 'Text' };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval'] });
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('IDBKeyRange', IDBKeyRange);
  vi.stubGlobal('window', globalThis);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function exportWith(...notes: string[]) {
  const service = new DatabaseService();
  for (const [index, note] of notes.entries()) await service.put('analyses', analysis(`a${index}`, note));
  await service.put('satires', satire);
  return { service, content: parseExport(await (await service.exportFullDatabase()).text()) };
}

it('restores a deleted database completely from its own export', async () => {
  const { service, content } = await exportWith('first', 'second');
  await service.clear('analyses');
  await service.clear('satires');
  expect(await service.addMissing({ analyses: content.analyses, satires: content.satires, chats: [] })).toBe(3);
  expect(await new DatabaseService().get('analyses', 'a1')).toMatchObject(analysis('a1', 'second'));
  expect(await new DatabaseService().get('satires', 's1')).toMatchObject(satire);
  expect(await service.idsOf('analyses')).toEqual(new Set(['a0', 'a1']));
});

it('never overwrites a record that exists', async () => {
  const { service, content } = await exportWith('old');
  await service.put('analyses', analysis('a0', 'changed later'));
  expect(await service.addMissing({ analyses: content.analyses, satires: content.satires })).toBe(0);
  expect(await new DatabaseService().get('analyses', 'a0')).toMatchObject({ notes: 'changed later' });
});

it('adds nothing at all if one record cannot be written', async () => {
  const { service, content } = await exportWith('one');
  await service.clear('analyses');
  await service.clear('satires');
  const add = IDBObjectStore.prototype.add;
  vi.spyOn(IDBObjectStore.prototype, 'add').mockImplementation(function fail(this: IDBObjectStore, ...args) {
    if (this.name === 'satires') throw new Error('full');
    return add.apply(this, args);
  });
  await expect(service.addMissing({ analyses: content.analyses, satires: content.satires })).rejects.toThrow('full');
  expect((await service.idsOf('analyses')).size).toBe(0);
});

it('can read the version that it writes', async () => {
  const { content } = await exportWith();
  expect(DB_VERSION).toBe(4);
  expect(content.satires).toHaveLength(1);
});
