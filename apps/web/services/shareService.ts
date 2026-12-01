/**
 * Share links. Everything is in the URL hash; nothing is sent to a server.
 * What a link may contain and how it is shown: see shareSchema.ts.
 */
import type { Language } from '../types';
import { MAX_ENCODED_LENGTH, MAX_SUMMARY, MAX_TITLE, validateSharePayload, type SharePayload } from './shareSchema';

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
  if (isUserCreated) {
    payload.title = title.trim().slice(0, MAX_TITLE);
    payload.summary = (summary ?? '').trim().slice(0, MAX_SUMMARY);
  }
  let encoded = toBase64Url(JSON.stringify(payload));
  // Characters take up to six bytes; a link that is too long would be refused when opened.
  while (encoded.length > MAX_ENCODED_LENGTH && payload.summary) {
    payload.summary = payload.summary.slice(0, Math.floor(payload.summary.length * 0.8));
    encoded = toBase64Url(JSON.stringify(payload));
  }
  return `${window.location.origin}${window.location.pathname}#/shared?data=${encoded}`;
}

/** The validated payload of the current URL, or null if there is none or it is invalid. */
export function parseShareLink(): SharePayload | null {
  const encoded = /[?&]data=([A-Za-z0-9_-]+)$/.exec(window.location.hash)?.[1];
  if (!encoded || encoded.length > MAX_ENCODED_LENGTH) return null;
  try {
    return validateSharePayload(JSON.parse(fromBase64Url(encoded)));
  } catch {
    return null;
  }
}

/** True for URLs of the shared view. */
export function isSharedView(): boolean {
  return window.location.hash.includes('/shared?data=');
}

// ── Copy share link to clipboard ──
export async function copyShareLink(link: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(link);
    return true;
  } catch {
    // Fallback for insecure contexts
    const textarea = document.createElement('textarea');
    textarea.value = link;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }
}
