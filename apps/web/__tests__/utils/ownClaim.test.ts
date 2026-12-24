import { describe, expect, it } from 'vitest';
import { buildClaimSheet, findSimilarEntries, formatClaimSheet } from '@/utils/ownClaim';
import { MAX_CLAIM_LENGTH } from '@/utils/factCheckDraft';
import { sourcesOf } from '@/data/references';
import { getStaticTheories } from '@/utils/theoryCatalog';

const de = { theories: getStaticTheories('de'), language: 'de' as const };
const en = { theories: getStaticTheories('en'), language: 'en' as const };
const contrails = 'Mein Nachbar sagt, die Kondensstreifen über unserer Stadt enthalten Aluminium. Chemtrails machen Menschen hier krank.';

describe('own claims on the device', () => {
  it('finds the matching entry in German and in English', () => {
    expect(findSimilarEntries(contrails, de).map(({ id }) => id)).toContain('t2');
    expect(findSimilarEntries('My neighbor says that chemtrails contain aluminum.', en).map(({ id }) => id)).toContain('t2');
  });

  it('says how many sources an entry has, and lists three entries at most', () => {
    const entries = findSimilarEntries(contrails, de);
    expect(entries.length).toBeLessThanOrEqual(3);
    for (const entry of entries) {
      expect(entry.sourceCount).toBe(sourcesOf(de.theories.find(({ id }) => id === entry.id)!).length);
    }
  });

  it('finds nothing instead of guessing when only everyday words match', () => {
    expect(findSimilarEntries('Gestern hat mein Bruder in der Küche einen Kuchen gebacken.', de)).toEqual([]);
    expect(findSimilarEntries('   ', de)).toEqual([]);
  });

  it('still finds an entry that is named only at the end of a long text', () => {
    const long = `${'Das ist ein langer Satz ohne Bezug. '.repeat(20)}Es geht um Chemtrails.`;
    expect(long.length).toBeGreaterThan(512);
    expect(findSimilarEntries(long, de).map(({ id }) => id)).toContain('t2');
  });

  it('splits the text into statements word for word and never adds a verdict', () => {
    const sheet = buildClaimSheet(contrails, de);
    expect(sheet.statements.map(({ text }) => text)).toEqual([
      'Mein Nachbar sagt, die Kondensstreifen über unserer Stadt enthalten Aluminium.',
      'Chemtrails machen Menschen hier krank.',
    ]);
    expect(sheet.statements[1].entries.map(({ id }) => id)).toContain('t2');
    expect(sheet.questions.length).toBeGreaterThan(0);
    expect(Object.keys(sheet).sort()).toEqual(['language', 'questions', 'statements', 'text']);
  });

  it('keeps a short text without a full stop as one statement', () => {
    expect(buildClaimSheet('5G macht krank', de).statements.map(({ text }) => text)).toEqual(['5G macht krank']);
  });

  it('leaves questions as questions and drops no statement of a long list', () => {
    const lines = Array.from({ length: 9 }, (_, i) => `Aussage Nummer ${i + 1} ist lang genug.`);
    const text = `Macht 5G wirklich krank? ${lines.join(' ')}`;
    expect(buildClaimSheet(text, de).statements.map(({ text: t }) => t)).toEqual(['Macht 5G wirklich krank?', ...lines]);
  });

  it('does not split at common abbreviations', () => {
    const text = 'Laut Dr. Muster sind z. B. Impfungen gefährlich.';
    expect(buildClaimSheet(text, de).statements.map(({ text: t }) => t)).toEqual([text]);
  });

  it('finds the entry although the wording is in quotation marks', () => {
    for (const text of ['Er sagte "Chemtrails machen hier alle krank" zu mir.', 'Er sagte „Chemtrails machen hier alle krank“ zu mir.']) {
      expect(findSimilarEntries(text, de).map(({ id }) => id)).toContain('t2');
    }
  });

  it('finds an entry that one very long sentence names only at its end', () => {
    const text = `Ich habe gehört, ${'dass jemand etwas ganz anderes erzählt und '.repeat(14)}dass es um Chemtrails geht.`;
    expect(text.length).toBeGreaterThan(600);
    expect(buildClaimSheet(text, de).statements).toHaveLength(1);
    expect(findSimilarEntries(text, de).map(({ id }) => id)).toContain('t2');
  });

  it.each([
    ['before a very long address', `Chemtrails,${'x'.repeat(600)} ende`],
    ['after many emojis', `${'😀'.repeat(400)} Chemtrails`],
    ['across the border of two parts', `${'x'.repeat(505)} Chemtrails ${'y'.repeat(300)}`],
  ])('skips no part of the text: %s', (_, text) => {
    expect(findSimilarEntries(text, de).map(({ id }) => id)).toContain('t2');
  });

  it('checks every entry, also the last one of a large catalog', () => {
    const others = Array.from({ length: 200 }, (_, i) => ({ ...de.theories[0], id: `x${i}`, title: `Eintrag ${i}`, tags: ['Nachbar'] }));
    const named = { ...de.theories[0], id: 'named', title: 'Sonderfall', tags: [] };
    expect(findSimilarEntries('Mein Nachbar kennt den Sonderfall', { language: 'de', theories: [...others, named] }).map(({ id }) => id)).toEqual(['named']);
  });

  it('finds nothing for a flat Earth, which is no longer in the catalog on purpose', () => {
    expect(findSimilarEntries('Die Erde ist eine Scheibe.', de)).toEqual([]);
    expect(findSimilarEntries('The Earth is flat.', en)).toEqual([]);
  });

  it('splits after dots of omission and after a closing quotation mark', () => {
    const parts = ['Das macht krank...', 'Er sagte: "Das ist gefährlich."', 'Sie sagte: „Stimmt nicht!“', 'Mehr weiß ich nicht.'];
    expect(buildClaimSheet(parts.join(' '), de).statements.map(({ text }) => text)).toEqual(parts);
  });

  it('does not split a date', () => {
    const text = 'Am 11. September 2001 war ich in New York.';
    expect(buildClaimSheet(text, de).statements.map((statement) => statement.text)).toEqual([text]);
  });

  it('splits after a number that ends a sentence', () => {
    const parts = ['Ich bin 30.', 'Danach gehe ich nach Hause.'];
    expect(buildClaimSheet(parts.join(' '), de).statements.map(({ text }) => text)).toEqual(parts);
  });

  it('cuts the text at the limit', () => {
    const sheet = buildClaimSheet('a'.repeat(MAX_CLAIM_LENGTH + 50), de);
    expect(sheet.statements.map(({ text }) => text).join('').length).toBeLessThanOrEqual(MAX_CLAIM_LENGTH);
  });

  it('writes a sheet that is marked as not checked and keeps markup in the text harmless', () => {
    const text = 'Chemtrails <img src=x onerror=alert(1)> [Klick](javascript:alert(1)) machen krank.';
    const markdown = formatClaimSheet(buildClaimSheet(text, de));
    expect(markdown).toContain('Nicht geprüft · kein Urteil');
    expect(markdown).not.toContain('<img');
    // A link needs an unescaped closing bracket.
    expect(markdown).toContain('\\[Klick\\](javascript:');
    expect(markdown).not.toMatch(/(?<!\\)\]\(/);
    expect(formatClaimSheet(buildClaimSheet('Chemtrails', en))).toContain('Not checked · no verdict');
  });
});
