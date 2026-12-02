/** The archive counts severe entries from the catalog's own levels (#302). */
import { describe, expect, it } from 'vitest';
import { archiveStats } from '@/components/archive/archiveStats';
import { countTiers, tiersOf } from '@/components/dashboard/catalog';
import { getStaticTheories } from '@/utils/theoryCatalog';

describe.each(['de', 'en'] as const)('archive stats (%s)', (language) => {
  it('counts the entries rated dangerous or a threat to democracy, as the Situation Report does', () => {
    const theories = getStaticTheories(language);
    const counts = countTiers(tiersOf(theories));
    const { severe } = archiveStats(theories);
    expect(severe).toBe(counts.high + counts.extreme);
    expect(severe).toBeGreaterThan(0);
  });

  it('averages the spread values and copes with an empty list', () => {
    const theories = getStaticTheories(language);
    const mean = Math.round(theories.reduce((sum, { popularity }) => sum + popularity, 0) / theories.length);
    expect(archiveStats(theories).avgViral).toBe(mean);
    expect(archiveStats([])).toEqual({ avgViral: 0, severe: 0 });
  });
});
