import { expect, it } from 'vitest';
import { CLAIM_PATTERNS } from '@/data/claimPatterns';
import { getStaticTheories } from '@/utils/theoryCatalog';

it('has patterns for entries of the catalog only, in both languages and in the form that is compared', () => {
  const ids = getStaticTheories('en').map(({ id }) => id);
  for (const [id, { de = [], en = [] }] of Object.entries(CLAIM_PATTERNS)) {
    expect(ids).toContain(id);
    expect([de.length > 0, en.length > 0], id).toEqual([true, true]);
    // Accents, capitals, empty words and plain spaces inside a group would never match.
    for (const line of [...de, ...en]) expect(line).toMatch(/^[a-z0-9_*/'-]+(\|[a-z0-9_*/'-]+)*( \+ [a-z0-9_*/'-]+(\|[a-z0-9_*/'-]+)*)*$/);
  }
});
