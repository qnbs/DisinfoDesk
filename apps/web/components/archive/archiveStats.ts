import type { Theory } from '../../types';
import { tierOf } from '../dashboard/catalog';

/**
 * The figures above the archive, counted from the entries shown. Severe means rated dangerous or a threat to
 * democracy; the levels are the catalog's own words in either language (the old count looked for "High" and
 * "Extreme", which no entry says, and showed 0).
 */
export function archiveStats(theories: readonly Theory[]): { avgViral: number; severe: number } {
  const avgViral = theories.length === 0 ? 0 : Math.round(theories.reduce((sum, { popularity }) => sum + popularity, 0) / theories.length);
  const severe = theories.filter((theory) => {
    const tier = tierOf(theory);
    return tier === 'high' || tier === 'extreme';
  }).length;
  return { avgViral, severe };
}
