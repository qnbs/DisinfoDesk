import { SOURCED_ENTRY_IDS } from '../../data/sourcedEntries';
import type { Theory } from '../../types';
import { tierOf, type Tier } from '../dashboard/catalog';

/**
 * The figures above the archive, counted from the entries shown. Severe means rated dangerous or a threat to
 * democracy; the levels are the catalog's own words in either language (the old count looked for "High" and
 * "Extreme", which no entry says, and showed 0).
 */
export function archiveStats(theories: readonly Theory[]): { sourced: number; severe: number } {
  return { sourced: theories.filter((theory) => sourceStateOf(theory) === 'sourced').length, severe: theories.filter(isSevere).length };
}

/** Whether the app lists sources that were read for an entry. Entries of the user have their own. */
export function sourceStateOf({ id, isUserCreated }: Pick<Theory, 'id' | 'isUserCreated'>): 'own' | 'sourced' | 'unsourced' {
  if (isUserCreated) return 'own';
  return SOURCED_ENTRY_IDS.has(id) ? 'sourced' : 'unsourced';
}

/** Rated dangerous or a threat to democracy. */
export function isSevere(theory: Pick<Theory, 'dangerLevel'>): boolean {
  const tier = tierOf(theory);
  return tier === 'high' || tier === 'extreme';
}

/** Keep badge ink and tint tied to the same appearance-aware tier. */
const BADGE: Record<Tier | 'unknown', string> = {
  low: '[--appearance-tier-ink:var(--dd-tier-low)]',
  medium: '[--appearance-tier-ink:var(--dd-tier-medium)]',
  high: '[--appearance-tier-ink:var(--dd-tier-high)]',
  extreme: '[--appearance-tier-ink:var(--dd-tier-extreme)]',
  unknown: '[--appearance-tier-ink:var(--dd-color-ink-muted)]',
};

/** The badge of an entry's level. It used to be green for every level, since it looked for words no entry uses. */
export const dangerBadgeClass = (theory: Pick<Theory, 'dangerLevel'>): string => BADGE[tierOf(theory) ?? 'unknown'];
