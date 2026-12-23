import type { Language, Theory } from '../types';
import { sourcesOf } from '../data/references';
import { translate } from '../i18n/translate';
import { MAX_CLAIM_LENGTH } from './factCheckDraft';
import { buildEvidenceChecklist, extractStructuralSignals } from '../services/hybrid/evidenceHeuristics';
import {
  getCachedRetrievalIndex,
  MAX_QUERY_CHARS,
  MAX_SEARCH_RESULTS,
  tokenizeForIndex,
  type RetrievalHit,
} from '../services/hybrid/localRetrieval';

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

/** After the end of a sentence, but not after "z. B." or a common abbreviation. */
const AFTER_SENTENCE = /(?<=[^\s.]{2}[.!?…]+)(?<!\b(?:Dr|Prof|Nr|St|Mr|Mrs|ca|bzw|usw|vs)\.)\s+/u;
/** After a quoted sentence, unless the sentence around it goes on. */
const AFTER_QUOTE = /(?<=[.!?…]["”“»«’')\]]+)\s+(?!\p{Ll})/u;
const SENTENCE_END = new RegExp(`${AFTER_SENTENCE.source}|${AFTER_QUOTE.source}|\\n+`, 'u');

const splitStatements = (text: string): string[] =>
  text.slice(0, MAX_CLAIM_LENGTH).split(SENTENCE_END).map(part => part.trim()).filter(Boolean);

/** One everyday word in a description is no similarity: the title or a keyword has to match, or several words. */
function isSimilar(hit: RetrievalHit, theory: Theory): boolean {
  if (hit.matchedTerms.length >= 3) return true;
  const names = new Set(tokenizeForIndex([theory.title, ...theory.tags].join(' ')));
  return hit.matchedTerms.some(term => names.has(term));
}

/** The search cuts long queries. The parts overlap, so that a word at the border is complete in one of them. */
const PART_STEP = MAX_QUERY_CHARS - 100;

function rankEntries(statements: string[], { theories, language }: Archive): SimilarEntry[] {
  const index = getCachedRetrievalIndex({ language, theories, authors: [], media: [] });
  const byId = new Map(theories.map(theory => [theory.id, theory]));
  const best = new Map<string, { theory: Theory; score: number }>();
  const keepBest = (theory: Theory, score: number) => {
    if (score > (best.get(theory.id)?.score ?? 0)) best.set(theory.id, { theory, score });
  };
  // The search takes straight quotation marks as "exactly this wording"; here they are only part of the text.
  const queries = statements.map(statement => statement.replaceAll('"', ' ')).flatMap(plain =>
    Array.from({ length: Math.ceil(plain.length / PART_STEP) }, (_, i) => plain.slice(i * PART_STEP, i * PART_STEP + MAX_QUERY_CHARS)));
  for (const query of queries) {
    for (const hit of index.search(query, { entityTypes: ['theory'], includeExcerpts: false, limit: MAX_SEARCH_RESULTS }).hits) {
      const theory = byId.get(hit.entityId);
      if (theory && isSimilar(hit, theory)) keepBest(theory, hit.score);
    }
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || a.theory.id.localeCompare(b.theory.id))
    .slice(0, MAX_ENTRIES)
    .map(({ theory }) => ({ id: theory.id, title: theory.title, sourceCount: sourcesOf(theory).length }));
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
