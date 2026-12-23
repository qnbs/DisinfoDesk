import { CLAIM_DRAFT_KEY, FACT_CHECK_DRAFT_KEY } from '../config/storageNames';

export interface FactCheckDraft {
  theoryId: string | null;
  searchQuery: string;
  notes: string;
  savedAt: number;
}

export const MAX_DRAFT_SEARCH_LENGTH = 200;
export const MAX_DRAFT_NOTES_LENGTH = 2000;
export const MAX_CLAIM_LENGTH = 1000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const readCappedString = (value: unknown, maxLength: number): string =>
  typeof value === 'string' ? value.slice(0, maxLength) : '';

const readTheoryId = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const readTimestamp = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : Date.now();

const hasDraftContent = (draft: Pick<FactCheckDraft, 'theoryId' | 'searchQuery' | 'notes'>): boolean =>
  draft.theoryId !== null || draft.searchQuery.trim().length > 0 || draft.notes.trim().length > 0;

export function loadFactCheckDraft(): FactCheckDraft | null {
  try {
    const raw = window.sessionStorage.getItem(FACT_CHECK_DRAFT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;

    const draft: FactCheckDraft = {
      theoryId: readTheoryId(parsed.theoryId),
      searchQuery: readCappedString(parsed.searchQuery, MAX_DRAFT_SEARCH_LENGTH),
      notes: readCappedString(parsed.notes, MAX_DRAFT_NOTES_LENGTH),
      savedAt: readTimestamp(parsed.savedAt),
    };

    return hasDraftContent(draft) ? draft : null;
  } catch {
    return null;
  }
}

export function saveFactCheckDraft(draft: Omit<FactCheckDraft, 'savedAt'>): void {
  try {
    if (!hasDraftContent(draft)) {
      window.sessionStorage.removeItem(FACT_CHECK_DRAFT_KEY);
      return;
    }
    const payload: FactCheckDraft = {
      theoryId: draft.theoryId,
      searchQuery: draft.searchQuery.slice(0, MAX_DRAFT_SEARCH_LENGTH),
      notes: draft.notes.slice(0, MAX_DRAFT_NOTES_LENGTH),
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(FACT_CHECK_DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function clearFactCheckDraft(): void {
  try {
    window.sessionStorage.removeItem(FACT_CHECK_DRAFT_KEY);
  } catch {
    // Ignore storage restrictions.
  }
}

/** Only for this tab, so that a reload does not lose the text. */
export function loadClaimDraft(): string {
  try {
    return (window.sessionStorage.getItem(CLAIM_DRAFT_KEY) ?? '').slice(0, MAX_CLAIM_LENGTH);
  } catch {
    return '';
  }
}

export function saveClaimDraft(text: string): void {
  try {
    if (text.trim()) window.sessionStorage.setItem(CLAIM_DRAFT_KEY, text.slice(0, MAX_CLAIM_LENGTH));
    else window.sessionStorage.removeItem(CLAIM_DRAFT_KEY);
  } catch {
    // Storage can be full or blocked; the text on the page stays.
  }
}
