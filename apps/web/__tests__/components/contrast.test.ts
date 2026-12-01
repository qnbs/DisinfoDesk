/** Text must be readable on every background of the app: WCAG 2 AA, 4.5:1 (#222). */
import { describe, expect, it } from 'vitest';

const sources = import.meta.glob('../../{components,contexts}/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('contrast', () => {
  // Measured on slate-950: slate-400 7.7, slate-500 4.2, slate-600 2.7. Lighter backgrounds make it worse.
  it.each(['text', 'placeholder'])('uses no gray for %s that is too dark', (kind) => {
    const tooDark = new RegExp(`(?<![\\w-])(?:[\\w-]+:)*${kind}-(?:slate|gray|zinc|neutral|stone)-(?:500|600|700)(?![\\w/-])`);
    expect(Object.entries(sources).filter(([, code]) => tooDark.test(code)).map(([path]) => path)).toEqual([]);
  });

  it('looks at all components', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(40);
  });
});
