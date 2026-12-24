import { LAST_EXPORT_KEY, REMINDER_PAUSE_KEY } from '../config/storageNames';
import { dbService } from './dbService';

const PAUSE_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
/** Fewer new records are not worth a reminder. */
const MIN_NEW_RECORDS = 3;

const VAULT_STORES = ['analyses', 'media_analyses', 'chats', 'satires'] as const;

function readTime(key: string): number {
  try {
    const time = Number(localStorage.getItem(key));
    return Number.isFinite(time) ? time : 0;
  } catch {
    return 0;
  }
}

function writeTime(key: string, time: number): void {
  try {
    localStorage.setItem(key, String(time));
  } catch { /* Then the reminder may come earlier than intended. */ }
}

const isRecent = (time: number, now: number): boolean => now - time < PAUSE_DAYS * DAY;

export interface BackupState {
  /** Records saved since the last export. */
  readonly unsaved: number;
  /** Null if there was no export on this device yet. */
  readonly lastExport: number | null;
}

/** What to remind of, or null: at most once in 30 days, and only if something worth keeping was added. */
export async function backupDue(now = Date.now()): Promise<BackupState | null> {
  const lastExport = readTime(LAST_EXPORT_KEY);
  if (isRecent(lastExport, now) || isRecent(readTime(REMINDER_PAUSE_KEY), now)) return null;
  let unsaved = 0;
  for (const store of VAULT_STORES) unsaved += await dbService.countSince(store, lastExport);
  return unsaved < MIN_NEW_RECORDS ? null : { unsaved, lastExport: lastExport || null };
}

export const pauseReminder = (now = Date.now()): void => writeTime(REMINDER_PAUSE_KEY, now);

/** A file with everything that is stored here is a copy, no matter which device wrote it. */
export function noteCopy(savedAt: number, now = Date.now()): void {
  writeTime(LAST_EXPORT_KEY, Math.max(readTime(LAST_EXPORT_KEY), Math.min(savedAt, now)));
}

/** Writes the export to a file and remembers when. */
export async function downloadExport(now = Date.now()): Promise<void> {
  const url = URL.createObjectURL(await dbService.exportFullDatabase());
  const link = document.createElement('a');
  link.href = url;
  link.download = `disinfodesk_vault_export_${new Date(now).toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  writeTime(LAST_EXPORT_KEY, now);
}
