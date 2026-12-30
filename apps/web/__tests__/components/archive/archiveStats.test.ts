/** The archive counts severe entries from the catalog's own levels (#302). */
import { describe, expect, it } from 'vitest';
import { archiveStats, dangerBadgeClass, isSevere, sourceStateOf } from '@/components/archive/archiveStats';
import { countTiers, tiersOf } from '@/components/dashboard/catalog';
import { sourcesOf } from '@/data/references';
import { getStaticTheories } from '@/utils/theoryCatalog';

describe.each(['de', 'en'] as const)('archive stats (%s)', (language) => {
  it('counts the entries rated dangerous or a threat to democracy, as the Situation Report does', () => {
    const theories = getStaticTheories(language);
    const counts = countTiers(tiersOf(theories));
    const { severe } = archiveStats(theories);
    expect(severe).toBe(counts.high + counts.extreme);
    expect(severe).toBeGreaterThan(0);
  });

  it('counts the entries with sources that were read and copes with an empty list', () => {
    const theories = getStaticTheories(language);
    expect(archiveStats(theories).sourced).toBe(theories.filter((theory) => sourcesOf(theory).length > 0).length);
    expect(archiveStats([])).toEqual({ sourced: 0, severe: 0 });
  });

  it('never says that an entry of the user has sources of the app', () => {
    expect(sourceStateOf({ id: 't4', isUserCreated: true })).toBe('own');
    expect(sourceStateOf({ id: 't4' })).toBe('sourced');
    expect(sourceStateOf({ id: 'unknown' })).toBe('unsourced');
  });

  it('colours every level of the data differently, and never a severe one like a harmless one', () => {
    const theories = getStaticTheories(language);
    const rated = theories.filter((theory) => Boolean(theory.dangerLevel));
    const byLevel = new Map(rated.map((theory) => [theory.dangerLevel, dangerBadgeClass(theory)]));
    expect(byLevel.size).toBe(4);
    expect(new Set(byLevel.values()).size).toBe(4);
    const harmless = rated.find((theory) => !isSevere(theory) && Boolean(theory.dangerLevel && /Harmless|Harmlos/.test(theory.dangerLevel)));
    for (const theory of rated.filter(isSevere)) expect(dangerBadgeClass(theory)).not.toBe(dangerBadgeClass(harmless ?? theory));
    for (const unrated of theories.filter((theory) => !theory.dangerLevel)) {
      expect(isSevere(unrated)).toBe(false);
      expect(dangerBadgeClass(unrated)).not.toBe(dangerBadgeClass(harmless ?? unrated));
    }
  });
});
