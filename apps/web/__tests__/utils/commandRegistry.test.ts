import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n/init';
import { NAV_GROUPS } from '@/components/layout/navigation';
import {
  buildNavigationCommands,
  buildSystemActionCommands,
  clearRecentCommandIds,
  isCommandModeQuery,
  isWithinOneEdit,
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

    expect(rankCommands({ commands: nav, rawQuery: 'Fabricator' })[0]?.id).toBe('nav-generator');
    expect(rankCommands({ commands: nav, rawQuery: 'viralitaet' })[0]?.id).toBe('nav-virality');
    expect(rankCommands({ commands: nav, rawQuery: 'autoren' })[0]?.id).toBe('nav-authors');
    expect(rankCommands({ commands: nav, rawQuery: 'zzzz-nonexistent-query' })).toEqual([]);
  });

  it('persists bounded recent command IDs (max 5), rejects unknown IDs, and clears cleanly', () => {
    const validIds = new Set(['nav-a', 'nav-b', 'nav-c', 'nav-d', 'nav-e', 'nav-f']);
    for (const commandId of ['nav-a', 'nav-b', 'nav-c', 'nav-d', 'nav-e', 'nav-f']) {
      recordRecentCommandId({ commandId, validIds });
    }
    recordRecentCommandId({ commandId: 'unknown-injected-query-text', validIds });
    recordRecentCommandId({ commandId: 'act-clear-recents', validIds });

    expect(readRecentCommandIds(validIds)).toEqual(['nav-f', 'nav-e', 'nav-d', 'nav-c', 'nav-b']);

    recordRecentCommandId({ commandId: 'nav-c', validIds });
    expect(readRecentCommandIds(validIds)).toEqual(['nav-c', 'nav-f', 'nav-e', 'nav-d', 'nav-b']);

    clearRecentCommandIds();
    expect(readRecentCommandIds(validIds)).toEqual([]);
  });

  it('tolerates bounded 1-edit typos (deletion, insertion, substitution, transposition) below exact/prefix matches', async () => {
    expect(isWithinOneEdit('archve', 'archive')).toBe(true);
    expect(isWithinOneEdit('genrator', 'generator')).toBe(true);
    expect(isWithinOneEdit('arhcive', 'archive')).toBe(true);
    expect(isWithinOneEdit('setings', 'settings')).toBe(true);
    expect(isWithinOneEdit('abc', 'abcdef')).toBe(false);

    await i18n.changeLanguage('en');
    const t = i18n.getFixedT('en');
    const nav = buildNavigationCommands({
      t,
      language: 'en',
      pathname: '/',
      appearancePreference: 'dark',
      highContrast: false,
      reducedMotion: false,
      hasRecents: false,
    });

    expect(rankCommands({ commands: nav, rawQuery: 'genrator' })[0]?.id).toBe('nav-generator');
    expect(rankCommands({ commands: nav, rawQuery: 'archve' })[0]?.id).toBe('nav-archive');
    expect(rankCommands({ commands: nav, rawQuery: 'einstelungen' })[0]?.id).toBe('nav-settings');
    // Short queries (<4 chars) do not trigger noisy typo matches
    expect(rankCommands({ commands: nav, rawQuery: 'xyz' })).toEqual([]);
  });
});
