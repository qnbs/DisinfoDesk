import type { Language } from '../../types';
import { CATALOG_REFERENCES } from '../../data/references';
import { translate } from '../../i18n/translate';
import { heuristicRegistry, type HeuristicRegistry } from './heuristicRegistry';
import {
  MAX_QUERY_CHARS,
  getCachedRetrievalIndex,
  tokenizeQueryTerms,
  type CorpusSnapshot,
  type RetrievalHit,
} from './localRetrieval';
import { buildEvidenceChecklist, extractStructuralSignals } from './evidenceHeuristics';
import { createAbortError } from './types';

/**
 * Guided offline research assistant for Debunk-Bot / Dr. Veritas (#436).
 *
 * Uses local BM25+ retrieval over curated catalog records and references plus deterministic
 * verification checklists. Never impersonates an LLM and explicitly abstains when no local
 * records match the user's question.
 */

export const MAX_ASSISTANT_INPUT_CHARS = 4000;

export interface OfflineAssistantInput {
  message: string;
  language: Language;
  snapshot: CorpusSnapshot;
  contextBrief?: string;
  contextId?: string | null;
  recentUserTurns?: readonly string[];
  maxHits?: number;
}

export interface OfflineAssistantBrief {
  markdown: string;
  matchedHits: RetrievalHit[];
  verificationChecklist: string[];
  sourceIds: string[];
  abstained: boolean;
  limitations: string[];
}

function formatHitBullet(hit: RetrievalHit): string {
  const provenance = hit.verificationStatus ? ` [${hit.verificationStatus}]` : '';
  const excerpt = hit.excerpt ? ` — ${hit.excerpt}` : '';
  const urlSuffix = hit.sourceUrl ? ` (${hit.sourceUrl})` : '';
  return `- **${hit.title}**${provenance} (\`${hit.link}\`)${excerpt}${urlSuffix}`;
}

function appendWithinBudget(parts: string[], candidate: string, maxChars: number): boolean {
  const next = parts.length > 0 ? `${parts.join(' ')} ${candidate}` : candidate;
  if (next.length > maxChars) return false;
  parts.push(candidate);
  return true;
}

function collectUniqueWithinBudget(params: {
  parts: string[];
  seen: Set<string>;
  candidates: readonly string[];
}): void {
  for (const candidate of params.candidates) {
    if (params.seen.has(candidate)) continue;
    if (appendWithinBudget(params.parts, candidate, MAX_QUERY_CHARS)) {
      params.seen.add(candidate);
    }
  }
}

function buildBoundedAssistantQuery(params: { message: string; contextBrief?: string }): string {
  const combined = params.contextBrief ? `${params.message} ${params.contextBrief}` : params.message;
  const boundedRaw = combined.slice(0, MAX_ASSISTANT_INPUT_CHARS).trim();
  if (boundedRaw.length <= MAX_QUERY_CHARS) return boundedRaw;

  const parts: string[] = [];
  const seen = new Set<string>();
  collectUniqueWithinBudget({ parts, seen, candidates: boundedRaw.match(/"[^"]{2,80}"/g) ?? [] });
  collectUniqueWithinBudget({ parts, seen, candidates: tokenizeQueryTerms(boundedRaw) });
  return parts.join(' ');
}

function theoryHasReferences(entityId: string, snapshot: CorpusSnapshot): boolean {
  if ((CATALOG_REFERENCES[entityId]?.length ?? 0) > 0) return true;
  const matched = snapshot.theories.find((theory) => theory.id === entityId);
  return (matched?.references?.length ?? 0) > 0;
}

function hasSupportingReferences(hits: readonly RetrievalHit[], snapshot: CorpusSnapshot): boolean {
  return hits.some(
    (hit) =>
      hit.entityType === 'reference' ||
      (hit.entityType === 'theory' && theoryHasReferences(hit.entityId, snapshot)),
  );
}

const REFERENTIAL = /\b(?:its|their|that theory|this claim|about it|about that|dessen|deren|dazu|darüber|diese theorie|diese behauptung)\b/iu;

const GENERIC_EVIDENCE_REQUEST = /^(?:what (?:evidence|proof|sources) (?:is|are) there|which sources are there|welche (?:belege|nachweise|quellen) gibt es|was gibt es für belege)[?! .]*$/iu;

function mentionedTheories(text: string, snapshot: CorpusSnapshot) {
  const words = ` ${text.toLocaleLowerCase().replace(/[^\p{L}\p{N}-]+/gu, ' ')} `;
  return snapshot.theories.filter(({ id, title }) => [id, title].some((value) => {
    const mention = value.toLocaleLowerCase().replace(/[^\p{L}\p{N}-]+/gu, ' ').trim();
    return mention.length >= 2 && words.includes(` ${mention} `);
  }));
}

function resolveAssistantContext(input: OfflineAssistantInput): string | null | undefined {
  const { message, snapshot } = input;
  const activeTheory = snapshot.theories.find(({ id }) => id === input.contextId);
  if (!REFERENTIAL.test(message)) {
    return GENERIC_EVIDENCE_REQUEST.test(message.trim()) ? activeTheory?.title : undefined;
  }
  if (mentionedTheories(message, snapshot).length) return undefined;
  for (const turn of (input.recentUserTurns ?? []).slice(-3).reverse()) {
    const matches = mentionedTheories(turn.slice(0, 500), snapshot);
    if (matches.length) return matches.length === 1 ? matches[0].title : null;
    if (!REFERENTIAL.test(turn.slice(0, 500))) break;
  }
  return activeTheory?.title ?? null;
}

/** Compose a deterministic, evidence-grounded bilingual research brief from local catalog records (#436). */
export function composeOfflineResearchBrief(input: OfflineAssistantInput): OfflineAssistantBrief {
  const { message, language, snapshot, contextBrief } = input;
  const maxHits = Math.max(1, Math.min(input.maxHits ?? 5, 10));
  const context = resolveAssistantContext(input);
  const query = buildBoundedAssistantQuery({ message, contextBrief: context ? `"${context}"` : contextBrief });
  const index = getCachedRetrievalIndex(snapshot);
  const searchResult = index.search(query, { limit: maxHits, includeExcerpts: true });

  const header = translate('services.hybrid.assistantHeader', {}, language);
  const limitation = translate('services.hybrid.assistantLimitation', {}, language);
  const hasMatches = context !== null && !searchResult.abstained && searchResult.hits.length > 0;
  const hasCuratedEvidence = hasMatches && hasSupportingReferences(searchResult.hits, snapshot);
  const signals = extractStructuralSignals({ text: message, maxClaims: 3 });
  const checklist = buildEvidenceChecklist({ signals, hasCuratedEvidence, language });

  const lines: string[] = [header, ''];
  if (hasMatches) {
    lines.push(`**${translate('services.hybrid.assistantMatchedHeading', {}, language)}**`);
    lines.push(...searchResult.hits.map(formatHitBullet), '');
  } else {
    lines.push(translate(context === null ? 'services.hybrid.assistantClarify' : 'services.hybrid.assistantNoMatch', {}, language), '');
  }

  lines.push(`**${translate('services.hybrid.assistantChecklistHeading', {}, language)}**`);
  lines.push(...checklist.map((item) => `- ${item}`));

  return {
    markdown: lines.join('\n'),
    matchedHits: hasMatches ? searchResult.hits : [],
    verificationChecklist: checklist,
    sourceIds: hasMatches ? Array.from(new Set(searchResult.hits.map((hit) => hit.entityId))) : [],
    abstained: !hasMatches,
    limitations: [limitation],
  };
}

/** Stream a deterministic offline research brief in small chunks while respecting `AbortSignal`. */
export async function* streamOfflineAssistantResponse(params: {
  input: OfflineAssistantInput;
  signal?: AbortSignal;
  chunkSize?: number;
}): AsyncGenerator<string> {
  if (params.signal?.aborted) throw createAbortError();
  const brief = composeOfflineResearchBrief(params.input);
  const size = Math.max(8, params.chunkSize ?? 32);

  for (let i = 0; i < brief.markdown.length; i += size) {
    if (params.signal?.aborted) throw createAbortError();
    yield brief.markdown.slice(i, i + size);
  }
}

function executeAssistantTask(params: { input: OfflineAssistantInput; maxHits: number }) {
  const brief = composeOfflineResearchBrief({ ...params.input, maxHits: params.maxHits });
  return {
    data: brief.abstained ? null : brief,
    abstained: brief.abstained,
    sourceIds: brief.sourceIds,
    retrievalMode: 'local-lexical' as const,
    limitations: brief.limitations,
  };
}

/** Register deterministic `debunkChat` basic & advanced handlers on the shared registry (#436). */
export function registerOfflineAssistantTasks(registry: HeuristicRegistry = heuristicRegistry): void {
  registry.register<OfflineAssistantInput, OfflineAssistantBrief>({
    taskId: 'debunkChat',
    tier: 'basic',
    ruleVersion: 'assistant-offline-basic-v1',
    maxInputChars: MAX_ASSISTANT_INPUT_CHARS,
    supportedLocales: ['de', 'en'],
    estimateInputChars: (input) => input.message.length + (input.contextBrief?.length ?? 0),
    execute: (input) => executeAssistantTask({ input, maxHits: 2 }),
  });

  registry.register<OfflineAssistantInput, OfflineAssistantBrief>({
    taskId: 'debunkChat',
    tier: 'advanced',
    ruleVersion: 'assistant-offline-adv-v1',
    maxInputChars: MAX_ASSISTANT_INPUT_CHARS,
    supportedLocales: ['de', 'en'],
    estimateInputChars: (input) => input.message.length + (input.contextBrief?.length ?? 0),
    execute: (input) => executeAssistantTask({ input, maxHits: 5 }),
  });
}

registerOfflineAssistantTasks(heuristicRegistry);
