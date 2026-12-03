export interface FactCheckDraft {
  theoryId: string | null;
  searchQuery: string;
  notes: string;
  savedAt: number;
}

const DRAFT_STORAGE_KEY = 'disinfodesk_factcheck_draft_v1';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export function loadFactCheckDraft(): FactCheckDraft | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;

    const theoryId = typeof parsed.theoryId === 'string' && parsed.theoryId.trim() ? parsed.theoryId : null;
    const searchQuery = typeof parsed.searchQuery === 'string' ? parsed.searchQuery.slice(0, 200) : '';
    const notes = typeof parsed.notes === 'string' ? parsed.notes.slice(0, 2000) : '';
    const savedAt = typeof parsed.savedAt === 'number' && Number.isFinite(parsed.savedAt) ? parsed.savedAt : Date.now();

    if (!theoryId && !searchQuery.trim() && !notes.trim()) return null;
    return { theoryId, searchQuery, notes, savedAt };
  } catch {
    return null;
  }
}

export function saveFactCheckDraft(draft: Omit<FactCheckDraft, 'savedAt'>): void {
  try {
    const hasContent = Boolean(draft.theoryId || draft.searchQuery.trim() || draft.notes.trim());
    if (!hasContent) {
      window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      return;
    }
    const payload: FactCheckDraft = {
      theoryId: draft.theoryId,
      searchQuery: draft.searchQuery.slice(0, 200),
      notes: draft.notes.slice(0, 2000),
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function clearFactCheckDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions.
  }
}
