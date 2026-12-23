import { z } from 'zod';
import type { Language, Theory } from '../types';
import { retiredTitle } from '@/data/retiredEntries';
import { getStaticTheories } from '@/utils/theoryCatalog';

/**
 * A share link is written by whoever sends it. Its content must never look like a statement
 * of DisinfoDesk: catalog entries are shown from the bundled data, and free text is accepted
 * only for user theories, which are shown with a notice.
 */

/** Checked before anything is decoded. */
export const MAX_ENCODED_LENGTH = 16 * 1024;
export const MAX_TITLE = 200;
export const MAX_SUMMARY = 4000;

const USER_THEORY_ID = /^custom_[A-Za-z0-9]{1,32}$/;
/** Links do not carry the id of a user theory: it has no meaning elsewhere and, after an import, any form. */
export const SHARED_USER_THEORY_ID = 'custom_shared';

const content = {
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  lang: z.enum(['de', 'en']),
};
const text = {
  title: z.string().trim().min(1).max(MAX_TITLE).optional(),
  summary: z.string().trim().max(MAX_SUMMARY).optional(),
};

const Version2 = z.strictObject({ version: z.literal(2), ...content, ...text });
export const findInCatalog = (id: string, lang: Language) => getStaticTheories(lang).find((entry) => entry.id === id);

/**
 * Links created before 2.1.0. Only theories could be shared from the user interface, but those of
 * a user could have any id after an import. What is not in the catalog is treated as theirs.
 */
const Version1 = z
  .strictObject({
    version: z.literal(1), type: z.literal('theory'), sharedAt: z.iso.datetime(), ...content, ...text, id: z.string().min(1).max(200),
  })
  .transform(({ id, lang, title, summary }) => ({
    version: 2 as const, id: findInCatalog(id, lang) || retiredTitle(id, lang) ? id : SHARED_USER_THEORY_ID, lang, title, summary,
  }));

const Payload = z
  .union([Version2, Version1])
  .refine(({ id, title }) => !USER_THEORY_ID.test(id) || title !== undefined, 'a user theory needs a title');

export interface SharePayload {
  version: 2;
  id: string;
  lang: Language;
  title?: string;
  summary?: string;
}

const FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];

export function validateSharePayload(data: unknown): SharePayload | null {
  const result = Payload.safeParse(data);
  if (!result.success) return null;
  // Zod drops some of these keys silently; a link that carries them is not one of ours.
  const keys = Object.keys(data as object);
  return keys.some((key) => FORBIDDEN_KEYS.includes(key)) ? null : result.data;
}

export type SharedContent =
  | { kind: 'catalog'; theory: Theory }
  | { kind: 'retired'; id: string; title: string }
  | { kind: 'user'; title: string; summary: string };

/** What may be shown for a valid link; null if it refers to nothing. */
export function resolveShared({ id, lang, title, summary }: SharePayload): SharedContent | null {
  const theory = findInCatalog(id, lang);
  if (theory) return { kind: 'catalog', theory };
  const retired = retiredTitle(id, lang);
  if (retired) return { kind: 'retired', id, title: retired };
  if (!USER_THEORY_ID.test(id) || !title) return null;
  return { kind: 'user', title, summary: summary ?? '' };
}
