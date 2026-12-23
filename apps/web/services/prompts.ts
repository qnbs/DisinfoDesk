/**
 * All prompts of the app. User and catalog text enters through wrapUserContent for deterministic
 * structural delimiting and marker neutralization (defense-in-depth input hygiene, not a guarantee
 * of semantic model-level instruction isolation). Raise PROMPT_VERSION with every change that can
 * alter generated results.
 */
import { promptLangLabel, translate } from '../i18n/translate';
import type { Language, MediaItem, SatireOptions, Theory } from '../types';
import { wrapUserContent } from './aiGuardService';

export const PROMPT_VERSION = 3;

const part = (key: string, language: Language, values: Record<string, string> = {}) =>
  translate(`services.prompts.${key}`, values, language);

/** What the model is told about looking things up. */
type Retrieval = 'retrievalOn' | 'retrievalOff';

const method = (language: Language, retrieval: Retrieval) => ({ rules: part('rules', language), retrieval: part(retrieval, language) });

export const theoryPrompt = (theory: Theory, language: Language, retrieval: Retrieval): string =>
  part('analyzeTheory', language, {
    title: wrapUserContent('TITLE', theory.title, 200),
    desc: wrapUserContent('DESC', theory.shortDescription, 1000),
    langLabel: promptLangLabel(language),
    ...method(language, retrieval),
    tiers: part('tiers', language),
  });

function formatPromptYear(year: number): string {
  return Number.isFinite(year) ? String(Math.trunc(year)) : 'Unknown';
}

function clampParanoiaLevel(level: number | undefined): string {
  const numeric = typeof level === 'number' && Number.isFinite(level) ? level : 50;
  return String(Math.min(100, Math.max(0, Math.round(numeric))));
}

export const mediaPrompt = ({ title, type, year }: MediaItem, language: Language): string =>
  part('mediaAnalyze', language, {
    title: wrapUserContent('TITLE', title, 200),
    type: wrapUserContent('TYPE', type, 60),
    year: formatPromptYear(year),
    langLabel: promptLangLabel(language),
    ...method(language, 'retrievalOff'),
  });

export function satirePrompt(language: Language, options: SatireOptions | undefined): string {
  const satire = part('satire', language, {
    topic: wrapUserContent('TOPIC', options?.topic || 'Fictional archival anomaly', 240),
    archetype: wrapUserContent('ARCHETYPE', options?.archetype || 'General', 80),
    level: clampParanoiaLevel(options?.paranoiaLevel),
    langLabel: promptLangLabel(language),
  });
  return `${satire}\n\n${part('satireFormat', language)}`;
}

export type EnhanceMode = 'EXPAND' | 'RED_TEAM' | 'TAGS';

interface Draft {
  title: string;
  draft: string;
}

export function enhancePrompt(mode: EnhanceMode, { title, draft }: Draft, language: Language): string {
  const langLabel = promptLangLabel(language);
  const theory = wrapUserContent('THEORY', `${title} - ${draft}`, 2200);
  if (mode === 'RED_TEAM') return part('enhanceRedTeam', language, { theory, langLabel });
  if (mode === 'TAGS') return `${part('enhanceTags', language, { theory, langLabel })}\n\n${part('enhanceTagsFormat', language)}`;
  const texts = { title: wrapUserContent('TITLE', title, 200), draft: wrapUserContent('DRAFT', draft, 2000) };
  return part('enhanceExpand', language, { ...texts, langLabel });
}

/** The style is added to own prompts as well: a picture must never look like evidence. */
export function imagePrompt(theory: Theory, language: Language, custom?: string): string {
  const topic = custom
    ? wrapUserContent('IMAGE', custom, 1000)
    : part('theoryImage', language, { title: wrapUserContent('TITLE', theory.title, 200) });
  return `${topic}\n\n${part('imageStyle', language)}`;
}

const withContext = (instruction: string, language: Language, contextBrief?: string) =>
  contextBrief
    ? `${instruction}\n\n${part('contextPackage', language, { contextBrief: wrapUserContent('CONTEXT', contextBrief, 6000) })}`
    : instruction;

export const chatInstruction = (language: Language, contextBrief?: string): string =>
  withContext(
    part('drVeritasSystem', language, method(language, 'retrievalOff')),
    language,
    contextBrief,
  );

export const liveInstruction = (language: Language, contextBrief?: string): string =>
  withContext(part('drVeritasLive', language), language, contextBrief);

export const chatMessage = (text: string): string => wrapUserContent('MESSAGE', text, 4000);
