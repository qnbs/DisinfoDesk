import type { Language, Theory } from '../types';
import { sourcesOf } from '../data/references';
import { translate } from '../i18n/translate';
import { MAX_CLAIM_LENGTH } from './factCheckDraft';
import { buildEvidenceChecklist, extractStructuralSignals } from '../services/hybrid/evidenceHeuristics';
import { matchEntries } from './claimMatching';

/** Works on the device only: compares a text with the archive and lists what would have to be checked. It never judges. */

const MAX_ENTRIES = 3;

export interface SimilarEntry {
  id: string;
  title: string;
  sourceCount: number;
}

export interface Archive {
  theories: readonly Theory[];
  language: Language;
}

export interface ClaimSheet {
  text: string;
  language: Language;
  statements: { text: string; entries: SimilarEntry[] }[];
  questions: string[];
}

/** After the end of a sentence, but not after "z. B.", a common abbreviation or a number as in "11. September". */
const AFTER_SENTENCE = /(?<=[^\s.]{2}[.!?…]+)(?<!\b(?:Dr|Prof|Nr|St|Mr|Mrs|ca|bzw|usw|vs)\.)(?!(?<=\b\d{1,3}\.)\s+(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jahrhundert|Jahrtausend|Weltkrieg)\b)\s+/u;
/** After a quoted sentence, unless the sentence around it goes on. */
const AFTER_QUOTE = /(?<=[.!?…]["”“»«’')\]]+)\s+(?!\p{Ll})/u;
const SENTENCE_END = new RegExp(`${AFTER_SENTENCE.source}|${AFTER_QUOTE.source}|\\n+`, 'u');

const splitStatements = (text: string): string[] =>
  text.slice(0, MAX_CLAIM_LENGTH).split(SENTENCE_END).map(part => part.trim()).filter(Boolean);

/** The entries that the statements name or paraphrase, the strongest match first. */
function rankEntries(statements: string[], { theories, language }: Archive): SimilarEntry[] {
  const best = new Map<string, number>();
  for (const statement of statements) {
    for (const [id, strength] of matchEntries(statement, theories, language)) best.set(id, Math.max(strength, best.get(id) ?? 0));
  }
  return theories
    .filter(({ id }) => best.has(id))
    .sort((a, b) => best.get(b.id)! - best.get(a.id)! || a.id.localeCompare(b.id))
    .slice(0, MAX_ENTRIES)
    .map((theory) => ({ id: theory.id, title: theory.title, sourceCount: sourcesOf(theory).length }));
}

export const findSimilarEntries = (text: string, archive: Archive): SimilarEntry[] =>
  rankEntries(splitStatements(text), archive);

export function buildClaimSheet(text: string, archive: Archive): ClaimSheet {
  const bounded = text.slice(0, MAX_CLAIM_LENGTH);
  return {
    text: bounded,
    language: archive.language,
    statements: splitStatements(bounded).map(statement => ({
      text: statement,
      entries: rankEntries([statement], archive),
    })),
    // Sources in the archive belong to its entries, never to this text.
    questions: buildEvidenceChecklist({
      signals: extractStructuralSignals({ text: bounded }),
      hasCuratedEvidence: false,
      language: archive.language,
    }),
  };
}

const escapeUserText = (value: string): string =>
  value.replace(/\s+/g, ' ').replace(/[\\`*_[\]#|]/g, '\\$&').replace(/</g, '&lt;').replace(/>/g, '&gt;').trim();

export function formatClaimSheet({ text, language, statements: parts, questions }: ClaimSheet): string {
  const say = (key: string, values = {}) => translate(`factCheck.own.${key}`, values, language);
  const statements = parts.flatMap(({ text: statement, entries }, i) => [
    `${i + 1}. ${escapeUserText(statement)}`,
    ...(entries.length > 0
      ? entries.map(entry => `   - ${say('similarEntry', { title: escapeUserText(entry.title), count: entry.sourceCount })}`)
      : [`   - ${say('sourceMissing')}`]),
  ]);
  return [
    `# ${say('sheetTitle')}`, '',
    `**${say('notChecked')}**`, '', say('notCheckedWhy'), '',
    `> ${escapeUserText(text)}`, '',
    `## ${say('statements')}`, '', ...statements, '',
    `## ${say('questions')}`, '', ...questions.map(question => `- ${question}`), '',
  ].join('\n');
}
