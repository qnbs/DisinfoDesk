import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { NAV_GROUPS } from '@/components/layout/navigation';
import {
  buildNavigationCommands,
  buildSystemActionCommands,
  clearRecentCommandIds,
  isCommandModeQuery,
  normalizeCommandText,
  rankCommands,
  readRecentCommandIds,
  recordRecentCommandId,
  stripCommandPrefix,
} from '@/utils/commandRegistry';

const ALL_NAV_PAGES = NAV_GROUPS.flatMap(({ pages }) => [...pages]);

afterEach(() => {
  clearRecentCommandIds();
});

describe('commandRegistry (#474)', () => {
  it('covers every canonical route in NAV_GROUPS with unique IDs in both EN and DE', async () => {
    for (const language of ['en', 'de'] as const) {
      await i18n.changeLanguage(language);
      const t = i18n.getFixedT(language);
      const nav = buildNavigationCommands({
        t,
        language,
        pathname: '/satire',
        appearancePreference: 'dark',
        highContrast: false,
        reducedMotion: false,
        hasRecents: false,
      });
      const actions = buildSystemActionCommands({
        t,
        language,
        pathname: '/satire',
        appearancePreference: 'dark',
        highContrast: false,
        reducedMotion: false,
        hasRecents: true,
      });

      expect(nav).toHaveLength(ALL_NAV_PAGES.length);
      expect(nav.map((c) => c.link)).toEqual(ALL_NAV_PAGES.map((p) => p.path));

      const allIds = [...nav, ...actions].map((c) => c.id);
      expect(new Set(allIds).size).toBe(allIds.length);
      expect(nav.find((c) => c.link === '/satire')?.isCurrent).toBe(true);
      expect(nav.find((c) => c.link === '/satire')?.emoji).toBe('💀');
      expect(actions.find((c) => c.id === 'act-theme-dark')?.isCurrent).toBe(true);
    }
  });

  it('normalizes German umlauts, eszett, and diacritics deterministically', () => {
    expect(normalizeCommandText('Viralität')).toBe('viralitaet');
    expect(normalizeCommandText('Tastenkürzel')).toBe('tastenkuerzel');
    expect(normalizeCommandText('Größe')).toBe('groesse');
    expect(isCommandModeQuery('/dark')).toBe(true);
    expect(isCommandModeQuery('  >theme')).toBe(true);
    expect(isCommandModeQuery('archive')).toBe(false);
    expect(stripCommandPrefix('/dark ')).toBe('dark');
    expect(stripCommandPrefix('>light')).toBe('light');
  });

  it('ranks exact, prefix, and bilingual alias matches cleanly (including Fabricator -> Generator)', async () => {
    await i18n.changeLanguage('de');
    const t = i18n.getFixedT('de');
    const nav = buildNavigationCommands({
      t,
      language: 'de',
      pathname: '/',
      appearancePreference: 'dark',
      highContrast: false,
      reducedMotion: false,
      hasRecents: false,
    });

    const fabricatorHits = rankCommands(nav, 'Fabricator');
    expect(fabricatorHits[0]?.id).toBe('nav-generator');

    const umlautHits = rankCommands(nav, 'viralitaet');
    expect(umlautHits[0]?.id).toBe('nav-virality');

    const featherHits = rankCommands(nav, 'autoren');
    expect(featherHits[0]?.id).toBe('nav-authors');

    expect(rankCommands(nav, 'zzzz-nonexistent-query')).toEqual([]);
  });

  it('persists bounded recent command IDs (max 5), rejects unknown IDs, and clears cleanly', () => {
    const valid = new Set(['nav-a', 'nav-b', 'nav-c', 'nav-d', 'nav-e', 'nav-f']);
    for (const id of ['nav-a', 'nav-b', 'nav-c', 'nav-d', 'nav-e', 'nav-f']) {
      recordRecentCommandId(id, valid);
    }
    recordRecentCommandId('unknown-injected-query-text', valid);
    recordRecentCommandId('act-clear-recents', valid);

    expect(readRecentCommandIds(valid)).toEqual(['nav-f', 'nav-e', 'nav-d', 'nav-c', 'nav-b']);

    // Re-running an existing recent command moves it to the front without duplicating
    recordRecentCommandId('nav-c', valid);
    expect(readRecentCommandIds(valid)).toEqual(['nav-c', 'nav-f', 'nav-e', 'nav-d', 'nav-b']);

    clearRecentCommandIds();
    expect(readRecentCommandIds(valid)).toEqual([]);
  });
});
