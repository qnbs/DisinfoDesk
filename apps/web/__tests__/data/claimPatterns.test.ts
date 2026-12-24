import { expect, it } from 'vitest';
import { CLAIM_CONCEPTS } from '@/data/claimConcepts';
import { CLAIM_PATTERNS, REAL_THINGS, SUSPICION } from '@/data/claimPatterns';
import { getStaticTheories } from '@/utils/theoryCatalog';

const LANGUAGES = ['de', 'en'] as const;
// Accents, capitals, empty words and plain spaces inside a group would never match.
const WORD = String.raw`\*?[a-z0-9%][a-z0-9_/'%-]*\$?`;
const GROUP = String.raw`!?(?:@[a-z_]+|${WORD})(?:\|(?:@[a-z_]+|${WORD}))*`;

it('has patterns for entries of the catalog only, in both languages and in the form that is compared', () => {
  const ids = getStaticTheories('en').map(({ id }) => id);
  const line = new RegExp(`^${GROUP}(?: \\+ ${GROUP})*$`);
  for (const id of REAL_THINGS) expect(ids).toContain(id);
  for (const [id, patterns] of Object.entries(CLAIM_PATTERNS)) {
    expect(ids).toContain(id);
    for (const language of LANGUAGES) {
      expect(patterns[language].length, id).toBeGreaterThan(0);
      for (const pattern of patterns[language]) expect(pattern).toMatch(line);
    }
  }
});

it('uses only shared meanings that exist in both languages', () => {
  expect(Object.keys(CLAIM_CONCEPTS.de)).toEqual(Object.keys(CLAIM_CONCEPTS.en));
  const word = new RegExp(`^${WORD}$`);
  for (const language of LANGUAGES) {
    for (const words of Object.values(CLAIM_CONCEPTS[language])) for (const entry of words.split('|')) expect(entry).toMatch(word);
    const used = [SUSPICION, ...Object.values(CLAIM_PATTERNS).flatMap((patterns) => patterns[language])].join('|').match(/@[a-z_]+/g) ?? [];
    for (const name of used) expect(CLAIM_CONCEPTS[language]).toHaveProperty(name.slice(1));
  }
});
