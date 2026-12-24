import type { AIProvider, SourceItem, Theory, TheoryDetail } from '../types';
import { cleanJsonOutput } from '../utils/aiJsonParsing';
import { sanitizeAIOutput } from './aiGuardService';
import { validateTheoryAnalysis, type TheoryAnalysis } from './aiValidationSchemas';
import { PROMPT_VERSION } from './prompts';

interface Answer {
  text: string;
  provider: AIProvider;
  model: string;
  host?: string;
  costUsd?: number;
  /** Pages that a search returned; empty for providers without search. */
  sources?: SourceItem[];
}

function parse(text: string): TheoryAnalysis | null {
  try {
    return validateTheoryAnalysis(JSON.parse(cleanJsonOutput(text)));
  } catch {
    return null;
  }
}

/** An answer in another form is shown as it is, without an assessment. */
const unreadable = (text: string): TheoryAnalysis => ({
  claims: [],
  fullDescription: sanitizeAIOutput(text) || '-',
  originStory: '-',
  evidenceFor: '-',
  evidenceAgainst: '-',
  expertView: '-',
  uncertainty: '-',
  evidenceTier: 'INSUFFICIENT',
});

/** What an answer contributes to a theory. */
export function toTheoryDetail(theory: Theory, { text, sources = [], ...madeBy }: Answer): TheoryDetail {
  const { evidenceAgainst, expertView, ...analysis } = parse(text) ?? unreadable(text);
  return {
    ...theory,
    ...analysis,
    debunking: evidenceAgainst,
    scientificConsensus: expertView,
    sources,
    origin: { ...madeBy, promptVersion: PROMPT_VERSION, retrieved: sources.length > 0 },
  };
}

/** Made with prompts that presupposed a result, or that have changed since. */
export const isOutdated = ({ origin }: TheoryDetail): boolean => origin?.promptVersion !== PROMPT_VERSION;
