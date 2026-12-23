import { describe, expect, it } from 'vitest';
import {
  filterResearchPortals,
  RESEARCH_LANDSCAPE_PORTALS,
  RESEARCH_PORTAL_CATEGORIES,
} from '@/data/researchLandscape';

describe('Pluralistic Research Candidate Registry (#400)', () => {
  it('registers all 32 named discovery portals with unique IDs, safe HTTPS URLs, and discovery-only flags', () => {
    expect(RESEARCH_LANDSCAPE_PORTALS).toHaveLength(32);
    expect(new Set(RESEARCH_LANDSCAPE_PORTALS.map((p) => p.id)).size).toBe(32);
    expect(new Set(RESEARCH_LANDSCAPE_PORTALS.map((p) => p.url)).size).toBe(32);

    for (const portal of RESEARCH_LANDSCAPE_PORTALS) {
      expect(new URL(portal.url).protocol).toBe('https:');
      expect(portal.isDiscoveryOnly).toBe(true);
      expect(RESEARCH_PORTAL_CATEGORIES).toContain(portal.category);
      expect(portal.scopeDe.trim().length).toBeGreaterThan(20);
      expect(portal.scopeEn.trim().length).toBeGreaterThan(20);
      expect(portal.cautionDe.trim().length).toBeGreaterThan(20);
      expect(portal.cautionEn.trim().length).toBeGreaterThan(20);
    }
  });

  it('covers institutional, investigative, scholarly, transparency, alternative, and cultural categories', () => {
    for (const category of RESEARCH_PORTAL_CATEGORIES) {
      expect(filterResearchPortals(category, '', 'en').length).toBeGreaterThanOrEqual(3);
    }
  });

  it('filters deterministically by category and localized text query in both languages', () => {
    const foiaEn = filterResearchPortals('official_archives', 'FOIA', 'en');
    expect(foiaEn.map((p) => p.id)).toContain('nsarchive');
    expect(foiaEn.map((p) => p.id)).toContain('fbi-vault');

    const altDe = filterResearchPortals('alternative_and_leaks', 'Narrativ', 'de');
    expect(altDe.map((p) => p.id)).toContain('wikispooks');

    expect(filterResearchPortals('all', 'nonexistent-portal-xyz', 'en')).toHaveLength(0);
  });
});
