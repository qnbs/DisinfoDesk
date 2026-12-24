import { z } from 'zod';
import type { StoredAnalysis, StoredChat, StoredMediaAnalysis, StoredSatire, Theory } from '../types';
import { TheoryV2Schema } from './aiValidationSchemas';

/**
 * Reads the file that `exportFullDatabase` writes (#209). The file may come from anywhere, so every record is checked.
 * Settings are left out on purpose: restoring adds what is missing and never changes how the app is set up.
 */

export const MAX_EXPORT_BYTES = 100 * 1024 * 1024;

export type ExportProblem = 'TOO_LARGE' | 'NOT_JSON' | 'NOT_AN_EXPORT' | 'NEWER_VERSION';

export class ExportReadError extends Error {
  constructor(readonly problem: ExportProblem) {
    super(problem);
    this.name = 'ExportReadError';
  }
}

export interface ExportContent {
  readonly savedAt: number | null;
  readonly analyses: StoredAnalysis[];
  readonly media_analyses: StoredMediaAnalysis[];
  readonly chats: StoredChat[];
  readonly satires: StoredSatire[];
  readonly ownDe: Theory[];
  readonly ownEn: Theory[];
  readonly favorites: string[];
  /** Records of the file that this app cannot read. */
  readonly unreadable: number;
}

/** The version of the database that wrote the file, see DB_VERSION. */
const NEWEST_VERSION = 4;

/** Later or earlier points in time are no valid Date and would make the formatting of the day throw. */
const TIMESTAMP = z.number().positive().max(8.64e15);

const RECORD = { id: z.string().min(1), title: z.string(), timestamp: TIMESTAMP };
const LANGUAGE = z.enum(['de', 'en']);

const analysis = z.looseObject({
  ...RECORD,
  language: LANGUAGE,
  notes: z.string().optional(),
  data: z.looseObject({
    fullDescription: z.string().default(''),
    originStory: z.string().default(''),
    debunking: z.string().default(''),
    scientificConsensus: z.string().default(''),
    sources: z.array(z.looseObject({ title: z.string(), url: z.string().optional(), snippet: z.string().optional() })).default([]),
    claims: z.array(z.string()).optional(),
    evidenceFor: z.string().optional(),
    uncertainty: z.string().optional(),
  }),
});
const mediaAnalysis = z.looseObject({
  ...RECORD,
  language: LANGUAGE,
  mediaType: z.string(),
  data: z.looseObject({
    plotSummary: z.string().optional(),
    hiddenSymbolism: z.string().optional(),
    predictiveProgramming: z.string().optional(),
    realWorldParallels: z.string().optional(),
  }),
});
const chat = z.looseObject({ ...RECORD, messages: z.array(z.looseObject({ role: z.enum(['user', 'model']), text: z.string() })) });
const satire = z.looseObject({ ...RECORD, content: z.string() });

const envelope = z.object({
  meta: z.object({ app: z.literal('DisinfoDesk_Vault'), version: z.number(), timestamp: TIMESTAMP.optional().catch(undefined) }),
  analyses: z.array(z.unknown()).default([]),
  media_analyses: z.array(z.unknown()).default([]),
  chats: z.array(z.unknown()).default([]),
  satires: z.array(z.unknown()).default([]),
  settings: z.array(z.unknown()).default([]),
});

function parseJson(text: unknown): unknown {
  if (typeof text !== 'string') return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

interface Readable<T> {
  readonly records: T[];
  readonly unreadable: number;
}

function readAll<T>(schema: z.ZodType, items: readonly unknown[]): Readable<T> {
  const read = items.map((item) => schema.safeParse(item)).filter((result) => result.success).map(({ data }) => data as T);
  return { records: read, unreadable: items.length - read.length };
}

/** Without the old expiry date, which the automatic cleanup would act on at once. */
const withoutExpiry = <T>({ records, unreadable }: Readable<T>): Readable<T> => ({
  records: records.map((record) => {
    const { expiresAt: _expired, ...rest } = record as T & { expiresAt?: unknown };
    return rest as T;
  }),
  unreadable,
});

const theoryState = z.object({ favorites: z.string().optional(), entitiesDe: z.string().optional(), entitiesEn: z.string().optional() });
const persisted = z.object({ key: z.literal('persist:theory_data'), value: z.string() });
const entities = z.object({ entities: z.record(z.string(), z.unknown()) });

const isOwn = (entry: unknown): boolean => (entry as { isUserCreated?: unknown } | null)?.isUserCreated === true;

function readOwnEntries(text: string | undefined): Readable<Theory> {
  const state = entities.safeParse(parseJson(text));
  return readAll<Theory>(TheoryV2Schema, state.success ? Object.values(state.data.entities).filter(isOwn) : []);
}

/** Own entries and favorites live in the saved state of the app, not in a store of their own. */
function readTheoryState(settings: readonly unknown[]) {
  const record = settings.map((item) => persisted.safeParse(item)).find((result) => result.success);
  const state = theoryState.safeParse(parseJson(record?.data?.value));
  const saved = state.success ? state.data : {};
  const favorites = z.array(z.string()).safeParse(parseJson(saved.favorites));
  return { de: readOwnEntries(saved.entitiesDe), en: readOwnEntries(saved.entitiesEn), favorites: favorites.success ? favorites.data : [] };
}

export function parseExport(text: string): ExportContent {
  const json = parseJson(text);
  if (json === undefined) throw new ExportReadError('NOT_JSON');
  const file = envelope.safeParse(json);
  if (!file.success) throw new ExportReadError('NOT_AN_EXPORT');
  const { meta, settings } = file.data;
  if (meta.version > NEWEST_VERSION) throw new ExportReadError('NEWER_VERSION');

  const analyses = withoutExpiry(readAll<StoredAnalysis>(analysis, file.data.analyses));
  const media = withoutExpiry(readAll<StoredMediaAnalysis>(mediaAnalysis, file.data.media_analyses));
  const chats = withoutExpiry(readAll<StoredChat>(chat, file.data.chats));
  const satires = withoutExpiry(readAll<StoredSatire>(satire, file.data.satires));
  const { de, en, favorites } = readTheoryState(settings);
  return {
    savedAt: meta.timestamp ?? null,
    analyses: analyses.records,
    media_analyses: media.records,
    chats: chats.records,
    satires: satires.records,
    ownDe: de.records,
    ownEn: en.records,
    favorites,
    unreadable: [analyses, media, chats, satires, de, en].reduce((sum, { unreadable }) => sum + unreadable, 0),
  };
}

export async function readExportFile(file: File): Promise<ExportContent> {
  if (file.size > MAX_EXPORT_BYTES) throw new ExportReadError('TOO_LARGE');
  return parseExport(await file.text());
}
