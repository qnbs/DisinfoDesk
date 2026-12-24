import { restoreOwn } from '../store/slices/theoriesSlice';
import type { AppDispatch, RootState } from '../store/store';
import type { Theory } from '../types';
import { noteCopy } from './backupReminder';
import { dbService } from './dbService';
import type { ExportContent } from './exportReader';

const STORES = ['analyses', 'media_analyses', 'chats', 'satires'] as const;

export type RestoreKind = (typeof STORES)[number] | 'own' | 'favorites';

export interface RestoreRow {
  readonly kind: RestoreKind;
  readonly added: number;
  readonly existing: number;
}

type OwnState = Pick<RootState['theories'], 'entitiesDe' | 'entitiesEn' | 'favorites'>;

function count(kind: RestoreKind, ids: readonly string[], isHere: (id: string) => boolean): RestoreRow {
  const unique = [...new Set(ids)];
  const existing = unique.filter(isHere).length;
  return { kind, added: unique.length - existing, existing };
}

const idsOf = (records: readonly { readonly id: string }[]): string[] => records.map(({ id }) => id);

/** An own entry exists once per language, but it is one entry for the user. */
function countOwn(content: ExportContent, state: OwnState): RestoreRow {
  const missing = (entries: readonly Theory[], here: Record<string, unknown>) => idsOf(entries).filter((id) => !here[id]);
  const added = new Set([...missing(content.ownDe, state.entitiesDe.entities), ...missing(content.ownEn, state.entitiesEn.entities)]);
  return count('own', idsOf([...content.ownDe, ...content.ownEn]), (id) => !added.has(id));
}

/** What would be added and what is already here, for each kind that the file contains. */
export async function compareExport(content: ExportContent, state: OwnState): Promise<RestoreRow[]> {
  const rows: RestoreRow[] = [];
  for (const store of STORES) {
    const here = await dbService.idsOf(store);
    rows.push(count(store, idsOf(content[store]), (id) => here.has(id)));
  }
  rows.push(countOwn(content, state), count('favorites', content.favorites, (id) => state.favorites.includes(id)));
  return rows.filter(({ added, existing }) => added + existing > 0);
}

/** Whether the file has every record that is stored here. */
async function containsAll(content: ExportContent): Promise<boolean> {
  for (const store of STORES) {
    const inFile = new Set(idsOf(content[store]));
    for (const id of await dbService.idsOf(store)) if (!inFile.has(id)) return false;
  }
  return true;
}

/** Records first, in one transaction. If that fails, own entries and favorites are not touched either. */
export async function restoreExport(content: ExportContent, dispatch: AppDispatch): Promise<void> {
  const { analyses, media_analyses, chats, satires, ownDe, ownEn, favorites } = content;
  const isCopy = await containsAll(content);
  await dbService.addMissing({ analyses, media_analyses, chats, satires });
  dispatch(restoreOwn({ de: ownDe, en: ownEn, favorites }));
  if (isCopy && content.savedAt !== null) noteCopy(content.savedAt);
}
