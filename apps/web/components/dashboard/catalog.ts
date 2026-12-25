import { CATALOG_PLACES } from '../../data/places';
import { DangerLevel, DangerLevelEn, type Theory } from '../../types';
import type { GlobeEntry } from './globeRender';

/** The four danger levels of the catalog, from low to extreme: the authors' classification, without a documented method. */
export const TIERS = ['low', 'medium', 'high', 'extreme'] as const;
export type Tier = (typeof TIERS)[number];

const GERMAN = Object.values(DangerLevel);
const ENGLISH = Object.values(DangerLevelEn);

/** The level of an entry, whichever language its data is in; null when omitted or outside the four. */
export function tierOf({ dangerLevel }: Pick<Theory, 'dangerLevel'>): Tier | null {
  if (!dangerLevel) return null;
  const index = Math.max(GERMAN.indexOf(dangerLevel as DangerLevel), ENGLISH.indexOf(dangerLevel as DangerLevelEn));
  return index < 0 ? null : TIERS[index];
}

/** The name of a level as the catalog writes it. */
export const tierName = (tier: Tier, language: string): string => (language === 'en' ? ENGLISH : GERMAN)[TIERS.indexOf(tier)];

/** Light shades, readable as text on the cards (`contrast.test.ts`). */
export const TIER_COLOR: Record<Tier, string> = { low: '#22d3ee', medium: '#fbbf24', high: '#fb923c', extreme: '#f87171' };

/** Darker equivalents for the transparent catalog sphere when it is drawn on a light surface. */
export const TIER_COLOR_LIGHT: Record<Tier, string> = { low: '#0e7490', medium: '#a16207', high: '#c2410c', extreme: '#b91c1c' };

/** The levels of the given entries, in a stable order: by id. Entries without a known level are left out. */
export function tiersOf(theories: readonly Theory[]): Tier[] {
  return [...theories]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(tierOf)
    .filter((tier): tier is Tier => tier !== null);
}

export function countTiers(tiers: readonly Tier[]): Record<Tier, number> {
  const counts: Record<Tier, number> = { low: 0, medium: 0, high: 0, extreme: 0 };
  for (const tier of tiers) counts[tier] += 1;
  return counts;
}

/** Entries per category, the largest first. */
export function countCategories(theories: readonly Theory[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const { category } of theories) counts.set(category, (counts.get(category) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** The entries for the globe, in a stable order: at the place their text names, or without one. */
export function globeEntries(theories: readonly Theory[]): GlobeEntry[] {
  return [...theories]
    .sort((a, b) => a.id.localeCompare(b.id))
    .flatMap((theory) => {
      const tier = tierOf(theory);
      const place = CATALOG_PLACES[theory.id];
      return tier ? [{ id: theory.id, tier, place: place && { lat: place.lat, lon: place.lon } }] : [];
    });
}
