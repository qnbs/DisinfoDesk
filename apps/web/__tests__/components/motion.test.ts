/** Motion: the app's own setting stops animations, and the Generator keeps its skull (#302). */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Skull } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { ICON_FLOURISH, NAV_EMOJI, NAV_GROUPS } from '@/components/layout/navigation';
import deNav from '@/locales/de/nav.json';
import enNav from '@/locales/en/nav.json';

const css = readFileSync(resolve(__dirname, '../../styles.css'), 'utf-8');

describe('motion', () => {
  // Layout sets this class for Settings → Interface → Reduced motion; until #302 no rule followed it.
  it('stops animations for the app setting, not only for the system setting', () => {
    const rule = /\.motion-reduce \*, \.motion-reduce \*::before, \.motion-reduce \*::after \{([^}]*)\}/.exec(css);
    expect(rule?.[1]).toMatch(/animation-duration: 0\.01ms !important/);
    expect(rule?.[1]).toMatch(/animation-iteration-count: 1 !important/);
    expect(rule?.[1]).toMatch(/transition-duration: 0\.01ms !important/);
  });

  it('gives the Generator its skull, which rattles when its link is pointed at or focused', () => {
    const generator = NAV_GROUPS.flatMap(({ pages }) => [...pages]).find(({ id }) => id === 'generator');
    expect(generator?.Icon).toBe(Skull);
    expect(ICON_FLOURISH.generator).toBe('nav-rattle');
    expect(NAV_EMOJI.generator).toBe('💀');
    expect(css).toMatch(/@keyframes rattle \{/);
    expect(css).toMatch(/\.group:hover \.nav-rattle,\s*\.group:focus-visible \.nav-rattle \{\s*animation: rattle/);
  });

  // #331 renamed the navigation to sound conventional; the owner restored its names (#302).
  const ORIGINAL = {
    en: { archive: 'The Archive', authors: 'Author Library', chat: 'Debunk-Bot', dangerous: 'Threats', dashboard: 'Dashboard',
      database: 'The Vault', editor: 'Theory Lab', generator: 'Generator', media: 'Media & Culture', virality: 'Virality' },
    de: { archive: 'Das Archiv', authors: 'Autoren-Bibliothek', chat: 'Debunk-Bot', dangerous: 'Bedrohungen', dashboard: 'Dashboard',
      database: 'Der Tresor', editor: 'Theorie-Labor', generator: 'Generator', media: 'Medien & Kultur', virality: 'Viralität' },
  };
  it.each([['de', deNav], ['en', enNav]] as const)('keeps the original names of the navigation in %s', (language, nav) => {
    expect(nav).toMatchObject(ORIGINAL[language]);
  });
});
