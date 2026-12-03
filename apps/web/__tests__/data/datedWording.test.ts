import { describe, expect, it } from 'vitest';
import { getStaticTheories } from '../../utils/theoryCatalog';

/**
 * Editorial freshness guard (A-06 / #139):
 * Flags known stale officeholder claims and undated rolling year-count durations
 * without mechanically forbidding legitimate general present-tense prose.
 */
const STALE_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(Heute:\s*Papst Franziskus ist|Today:\s*Pope Francis is|Papst Franziskus ist erster|Pope Francis is first)\b/i,
    reason: 'Pope Francis died on 2025-04-21; use dated pontificate wording (2013–2025).',
  },
  {
    pattern: /\b(seit\s+\d+\s+Jahren|for\s+\d+\s+years)\b/i,
    reason: 'Rolling year counts drift every year; anchor to a specific year or decade instead.',
  },
];

describe('Catalog dated wording guard (A-06)', () => {
  it.each(['de', 'en'] as const)('contains no stale officeholder phrasing or rolling year durations in %s catalog', (lang) => {
    const violations: string[] = [];
    for (const theory of getStaticTheories(lang)) {
      for (const { pattern, reason } of STALE_PATTERNS) {
        if (pattern.test(theory.shortDescription)) {
          violations.push(`[${lang}:${theory.id}] ${reason}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
