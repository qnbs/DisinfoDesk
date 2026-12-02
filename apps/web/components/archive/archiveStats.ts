import type { Theory } from '../../types';
import { tierOf, type Tier } from '../dashboard/catalog';

/**
 * The figures above the archive, counted from the entries shown. Severe means rated dangerous or a threat to
 * democracy; the levels are the catalog's own words in either language (the old count looked for "High" and
 * "Extreme", which no entry says, and showed 0).
 */
export function archiveStats(theories: readonly Theory[]): { avgViral: number; severe: number } {
  const avgViral = theories.length === 0 ? 0 : Math.round(theories.reduce((sum, { popularity }) => sum + popularity, 0) / theories.length);
  return { avgViral, severe: theories.filter(isSevere).length };
}

/** Rated dangerous or a threat to democracy. */
export function isSevere(theory: Pick<Theory, 'dangerLevel'>): boolean {
  const tier = tierOf(theory);
  return tier === 'high' || tier === 'extreme';
}

/** One colour per level, the tones of the catalog globe; text shades readable on the cards. */
const BADGE: Record<Tier | 'unknown', string> = {
  low: 'text-cyan-300 border-cyan-800/60 bg-cyan-950/40',
  medium: 'text-amber-300 border-amber-800/60 bg-amber-950/40',
  high: 'text-orange-300 border-orange-800/60 bg-orange-950/40',
  extreme: 'text-red-300 border-red-800/60 bg-red-950/40',
  unknown: 'text-slate-300 border-slate-700 bg-slate-900/60',
};

/** The badge of an entry's level. It used to be green for every level, since it looked for words no entry uses. */
export const dangerBadgeClass = (theory: Pick<Theory, 'dangerLevel'>): string => BADGE[tierOf(theory) ?? 'unknown'];
