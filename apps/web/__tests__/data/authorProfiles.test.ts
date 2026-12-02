/** Profiles of real people state only what their sources document (#139, #162). */
import { describe, expect, it } from 'vitest';
import { AUTHORS_DATA, DECEASED_AUTHORS } from '@/data/authors';
import { CHECKED_LIVING_AUTHORS } from '@/data/authors.checked';
import { UNREVIEWED_AUTHORS } from '@/data/authors.unreviewed';

describe('author profiles', () => {
  it.each(CHECKED_LIVING_AUTHORS.map((author) => [author.name, author] as const))('%s is checked against two independent sources', (_, author) => {
    const sources = author.sources ?? [];
    expect(sources.length).toBeGreaterThanOrEqual(2);
    for (const { url, label } of sources) {
      expect(new URL(url).protocol).toBe('https:');
      expect(label.trim()).not.toBe('');
    }
    expect(new Set(sources.map(({ url }) => new URL(url).hostname)).size).toBe(sources.length);
    expect(author.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(author.checkedOn ?? ''))).toBe(false);
    expect(author.lifespan).toMatch(/^\d{4}–$/);
    expect(author.bioDe.length).toBeGreaterThan(100);
    expect(author.bioEn.length).toBeGreaterThan(100);
  });

  it('says on every living profile that it is a living person, in both languages', () => {
    for (const author of AUTHORS_DATA.filter(({ lifespan }) => /–$/.test(lifespan))) {
      expect(author.disclaimerDe, author.name).toMatch(/^Lebende Person\./);
      expect(author.disclaimerEn, author.name).toMatch(/^Living person\./);
    }
  });

  it('keeps every person in one place only', () => {
    const all = [...DECEASED_AUTHORS, ...CHECKED_LIVING_AUTHORS, ...UNREVIEWED_AUTHORS];
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    expect(new Set(all.map(({ name }) => name)).size).toBe(all.length);
  });

  it('records that Erich von Däniken died in 2026', () => {
    expect(DECEASED_AUTHORS.find(({ name }) => name === 'Erich von Däniken')?.lifespan).toBe('1935–2026');
  });
});
