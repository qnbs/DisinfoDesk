/**
 * Share links. Everything is in the URL hash; nothing is sent to a server.
 * What a link may contain and how it is shown: see shareSchema.ts.
 */
import type { Language } from '../types';
import {
  MAX_ENCODED_LENGTH, MAX_SUMMARY, MAX_TITLE, SHARED_USER_THEORY_ID, findInCatalog, validateSharePayload, type SharePayload,
} from './shareSchema';

function toBase64Url(text: string): string {
  // One character at a time: spreading a long array exceeds the argument limit.
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/** Cuts text without leaving half of a surrogate pair, such as half an emoji. */
const cut = (text: string, length: number) => text.slice(0, length).replace(/[\uD800-\uDBFF]$/, '');

interface ShareSource {
  id: string;
  lang: Language;
  title: string;
  summary?: string;
  isUserCreated?: boolean;
}

/** Catalog entries are shared by id; only user theories carry their text. */
export function generateShareLink({ id, lang, title, summary, isUserCreated }: ShareSource): string {
  const payload: SharePayload = { version: 2, id, lang };
  // An import does not have to mark its theories; what is not in the catalog can only be shared as text.
  if (isUserCreated || !findInCatalog(id, lang)) {
    payload.id = SHARED_USER_THEORY_ID;
    payload.title = cut(title.trim(), MAX_TITLE) || '—';
    payload.summary = cut((summary ?? '').trim(), MAX_SUMMARY);
  }
  let encoded = toBase64Url(JSON.stringify(payload));
  // Characters take up to six bytes; a link that is too long would be refused when opened.
  while (encoded.length > MAX_ENCODED_LENGTH && payload.summary) {
    payload.summary = cut(payload.summary, Math.floor(payload.summary.length * 0.8));
    encoded = toBase64Url(JSON.stringify(payload));
  }
  return `${window.location.origin}${window.location.pathname}#/shared?data=${encoded}`;
}

/** The validated payload of a URL hash or query, or null if there is none or it is invalid. */
export function parseShareLink(source = window.location.hash): SharePayload | null {
  const encoded = /[?&]data=([A-Za-z0-9_-]+)$/.exec(source)?.[1];
  if (!encoded || encoded.length > MAX_ENCODED_LENGTH) return null;
  try {
    return validateSharePayload(JSON.parse(fromBase64Url(encoded)));
  } catch {
    return null;
  }
}

/** For browsers and contexts without the clipboard API. */
function copyWithSelection(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  try {
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}

/** Copies a link and says whether that worked. Never rejects. */
export async function copyShareLink(link: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(link);
    return true;
  } catch {
    return copyWithSelection(link);
  }
}
