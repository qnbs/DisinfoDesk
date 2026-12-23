import { describe, expect, it } from 'vitest';
import { findSimilarEntries } from '@/utils/ownClaim';
import { getStaticTheories } from '@/utils/theoryCatalog';
import { HELD_OUT, TUNING, type ClaimSentence } from '../fixtures/claimSentences';

const PARTS = { tuning: TUNING, 'held out': HELD_OUT };

/**
 * Before the paraphrases, 48 of 76 claims found their entry first, and 52 of 72 everyday sentences got a wrong one.
 * One person wrote both the sentences and the patterns, so sentences of others will do worse than these.
 */
describe.each(['de', 'en'] as const)('claims in other words (%s)', (language) => {
  const archive = { theories: getStaticTheories(language), language };
  const found = (text: string) => findSimilarEntries(text, archive).map(({ id }) => id);

  describe.each(Object.entries(PARTS))('%s', (_, sentences) => {
    const claims = sentences[language].filter((sentence): sentence is readonly [string, string] => sentence[1] !== null);
    const everyday = sentences[language].filter(([, entry]: ClaimSentence) => entry === null).map(([text]) => text);

    it.each(claims)('"%s" is about %s', (text, entry) => expect(found(text)[0]).toBe(entry));
    it.each(everyday)('"%s" is about no entry', (text) => expect(found(text)).toEqual([]));
  });
});

it('covers at least 100 sentences in both languages', () => {
  const all = [TUNING, HELD_OUT].flatMap(({ de, en }) => [de, en]);
  expect(all.flat().length).toBeGreaterThanOrEqual(100);
  expect(new Set(all.flat().map(([text]) => text)).size).toBe(all.flat().length);
});
