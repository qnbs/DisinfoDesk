/**
 * Zod Schemas for all AI Responses
 * 
 * Provides runtime validation for every AI response shape.
 * Ensures type safety even when the AI returns malformed data.
 * Each schema has a safe parse function that returns validated data or a fallback.
 */
import { z } from 'zod';
import { CLAIM_RESULTS, CLAIM_ROLES, ENTRY_TYPES, EVIDENCE_TIERS } from '../types/models';
import { countDistinctPublishers, hasPrimaryOrOfficialSource } from '../utils/claimAssessment';
import { sanitizeAIOutput, sanitizeToPlainText } from './aiGuardService';

// --- Theory Analysis Schema ---

const MISSING = '-';
const prose = z.string().trim().min(1).catch(MISSING);

/** Sources are not part of it: a title that a model names is no source (#147). */
const TheoryAnalysisSchema = z.object({
  claims: z.array(z.string().trim().min(1).max(500)).max(12).catch([]),
  fullDescription: prose,
  originStory: prose,
  evidenceFor: prose,
  evidenceAgainst: prose,
  expertView: prose,
  uncertainty: prose,
  // Anything else than a known value means that there is no assessment.
  evidenceTier: z.enum(EVIDENCE_TIERS).catch('INSUFFICIENT'),
});

export type TheoryAnalysis = z.infer<typeof TheoryAnalysisSchema>;

const clean = (text: string) => sanitizeAIOutput(text) || MISSING;

/** The analysis in an answer, or null if it is none. Missing parts are marked, never filled in. */
export function validateTheoryAnalysis(data: unknown): TheoryAnalysis | null {
  const result = TheoryAnalysisSchema.safeParse(data);
  if (!result.success || result.data.fullDescription === MISSING) return null;
  const { claims, evidenceTier, ...texts } = result.data;
  const cleaned = Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, clean(text)])) as typeof texts;
  return { ...cleaned, claims: claims.map(sanitizeToPlainText).filter(Boolean), evidenceTier };
}

// --- Media Analysis Schema ---

export const MediaAnalysisSchema = z.object({
  plotSummary: z.string().default('No plot summary.'),
  hiddenSymbolism: z.string().default('No symbolism analysis.'),
  predictiveProgramming: z.string().default('No predictive programming data.'),
  realWorldParallels: z.string().default('No parallels identified.'),
});

export type ValidatedMediaAnalysis = z.infer<typeof MediaAnalysisSchema>;

export function validateMediaAnalysis(data: unknown): ValidatedMediaAnalysis {
  const result = MediaAnalysisSchema.safeParse(data);
  if (result.success) {
    return {
      plotSummary: sanitizeAIOutput(result.data.plotSummary),
      hiddenSymbolism: sanitizeAIOutput(result.data.hiddenSymbolism),
      predictiveProgramming: sanitizeAIOutput(result.data.predictiveProgramming),
      realWorldParallels: sanitizeAIOutput(result.data.realWorldParallels),
    };
  }
  return {
    plotSummary: 'Analysis format error.',
    hiddenSymbolism: '-',
    predictiveProgramming: '-',
    realWorldParallels: '-',
  };
}

// --- Satire Response Schema ---

export const SatireResponseSchema = z.object({
  title: z.string().min(1).default('Untitled Satire'),
  content: z.string().min(1).default('Content generation failed.'),
});

export type ValidatedSatireResponse = z.infer<typeof SatireResponseSchema>;

/** Inside the content, so that it stays with the text when that is copied or exported. */
export const SATIRE_MARK = 'SATIRE · AI-GENERATED';

export function markSatire(content: string): string {
  const text = content.replaceAll(SATIRE_MARK, '').trim();
  return `${SATIRE_MARK}\n\n${text}\n\n${SATIRE_MARK}`;
}

/** False means that the content from `validateSatireResponse` is a text of the app: its error or the default above. */
export const hasSatireContent = (data: unknown): boolean =>
  SatireResponseSchema.extend({ content: z.string().trim().min(1) }).safeParse(data).success;

export function validateSatireResponse(data: unknown): ValidatedSatireResponse {
  const result = SatireResponseSchema.safeParse(data);
  if (result.success) {
    return {
      title: sanitizeToPlainText(result.data.title),
      content: markSatire(sanitizeAIOutput(result.data.content)),
    };
  }
  return { title: 'Generation Error', content: 'Satire could not be validated.' };
}

// --- Chat Message Schema ---

export const ChatResponseSchema = z.object({
  text: z.string().min(1),
});

export function validateChatResponse(text: unknown): string {
  if (typeof text !== 'string' || !text.trim()) {
    return 'No response received.';
  }
  return sanitizeAIOutput(text);
}

// --- Enhance Theory Schema ---

export const EnhanceTagsSchema = z.object({
  tags: z.array(z.string().max(100)).max(20).default([]),
});

export function validateEnhanceTags(data: unknown): string[] {
  const result = EnhanceTagsSchema.safeParse(data);
  if (result.success) {
    return result.data.tags.map(t => sanitizeToPlainText(t));
  }
  return [];
}

export function validateEnhanceText(text: unknown): string {
  if (typeof text !== 'string') return '';
  return sanitizeAIOutput(text);
}

// --- Theory v2 Schema (used by editor + AI enrichment) ---

export const TheorySourceSchema = z.object({
  url: z.string().url(),
  titleDe: z.string().min(1),
  titleEn: z.string().min(1),
  publisher: z.string().optional(),
  publishedYear: z.number().int().min(1500).max(2100).optional(),
  verificationStatus: z.enum(['VERIFIED', 'CONTESTED', 'DEBUNKED', 'PRIMARY', 'ARCHIVED']),
  archiveUrl: z.string().url().optional(),
  // Source engineering (#368, #145, #400): validated, not stripped, so that a validated entry keeps what its page shows.
  kind: z.enum(['primary', 'official', 'scholarly', 'journalism', 'reference']).optional(),
  claimRelation: z.enum(['supports', 'refutes', 'contextualizes', 'documents_narrative', 'lead']).optional(),
  claimScopeDe: z.string().min(1).optional(),
  claimScopeEn: z.string().min(1).optional(),
  authors: z.string().min(1).optional(),
  doi: z.string().regex(/^10\.\d{4,9}\/\S+$/).optional(),
  noteDe: z.string().min(1).optional(),
  noteEn: z.string().min(1).optional(),
  limitationsDe: z.string().min(1).optional(),
  limitationsEn: z.string().min(1).optional(),
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((day) => !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day)).optional(),
});

export const RelatedTheoryLinkSchema = z.object({
  id: z.string().min(1),
  relation: z.enum(['PARENT', 'CHILD', 'SIBLING', 'CONTRADICTS', 'EVOLVED_FROM']),
  weight: z.number().min(0).max(100),
});

export const TheoryEntryTypeSchema = z.enum(ENTRY_TYPES);

export const TheoryClaimSchema = z.object({
  id: z.string().min(1),
  textDe: z.string().min(1),
  textEn: z.string().min(1),
  role: z.enum(CLAIM_ROLES),
  result: z.enum(CLAIM_RESULTS).default('pending'),
  sources: z.array(TheorySourceSchema).default([]),
  reasonDe: z.string().min(1),
  reasonEn: z.string().min(1),
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((day) => !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day)).optional(),
  wouldChangeDe: z.string().min(1),
  wouldChangeEn: z.string().min(1),
  searchNoteDe: z.string().trim().min(1).optional(),
  searchNoteEn: z.string().trim().min(1).optional(),
}).superRefine((claim, ctx) => {
  if (claim.result === 'documented') {
    const supporting = claim.sources.filter((s) => (s.claimRelation ?? 'supports') === 'supports');
    if (supporting.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['sources'],
        message: 'A documented claim requires at least one supporting source.',
      });
    }
    const pool = supporting.length > 0 ? supporting : claim.sources;
    if (countDistinctPublishers(pool) < 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['sources'],
        message: 'A documented claim requires at least two distinct publishers.',
      });
    }
    if (!hasPrimaryOrOfficialSource(pool)) {
      ctx.addIssue({
        code: 'custom',
        path: ['sources'],
        message: 'A documented claim requires at least one primary or official source.',
      });
    }
  }
  if (claim.result === 'unsupported' && (!claim.searchNoteDe?.trim() || !claim.searchNoteEn?.trim())) {
    ctx.addIssue({
      code: 'custom',
      path: ['searchNoteEn'],
      message: 'An unsupported claim must note the search in both German and English.',
    });
  }
});

export const DocumentedHarmSchema = z.object({
  harmedDe: z.string().min(1),
  harmedEn: z.string().min(1),
  responsibleDe: z.string().min(1),
  responsibleEn: z.string().min(1),
  outcomeDe: z.string().min(1),
  outcomeEn: z.string().min(1),
  sources: z.array(TheorySourceSchema).min(1),
});

/**
 * Full Theory schema (v1 + v2 + Step 6 additive fields). All v2 and Step 6 fields are optional
 * so v1/v2.3.x entries remain valid. AI enrichment output is validated against
 * TheoryEnrichmentSchema below, which is a subset.
 */
export const TheoryV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  shortDescription: z.string().min(1),
  category: z.string().min(1),
  dangerLevel: z.string().min(1).optional(),
  popularity: z.number().min(0).max(100).optional(),
  originYear: z.string().optional(),
  tags: z.array(z.string()).default([]),
  imageUrl: z.string().optional(),
  relatedIds: z.array(z.string()).optional(),
  isUserCreated: z.boolean().optional(),
  lastEdited: z.number().optional(),

  // v2
  schemaVersion: z.union([z.literal(1), z.literal(2)]).optional(),
  lastUpdated: z.number().optional(),
  references: z.array(TheorySourceSchema).optional(),
  harmLevel: z.enum(['NEGLIGIBLE', 'INDIVIDUAL', 'COMMUNITY', 'DEMOCRATIC', 'EXISTENTIAL']).optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']).optional(),
  factCheckNoteDe: z.string().optional(),
  factCheckNoteEn: z.string().optional(),
  whyItSpreadsDe: z.string().optional(),
  whyItSpreadsEn: z.string().optional(),
  counterArgumentsDe: z.array(z.string()).optional(),
  counterArgumentsEn: z.array(z.string()).optional(),
  relatedTheories: z.array(RelatedTheoryLinkSchema).optional(),
  linkedAuthorIds: z.array(z.string()).optional(),
  linkedMediaIds: z.array(z.string()).optional(),

  // Step 6 ("Documented or invented?", ADR-0013)
  entryType: TheoryEntryTypeSchema.optional(),
  assessedClaims: z.array(TheoryClaimSchema).min(2).max(6).optional(),
  documentedHarm: DocumentedHarmSchema.optional(),
}).superRefine((theory, ctx) => {
  if (theory.entryType === 'documented_case' && theory.dangerLevel) {
    ctx.addIssue({
      code: 'custom',
      path: ['dangerLevel'],
      message: 'A documented_case entry must not carry a dangerLevel.',
    });
  }
  if (theory.assessedClaims) {
    const seen = new Set<string>();
    for (const claim of theory.assessedClaims) {
      if (seen.has(claim.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['assessedClaims'],
          message: `Duplicate claim id "${claim.id}".`,
        });
      }
      seen.add(claim.id);
    }
  }
});

/**
 * AI enrichment output — what the Phase 2 enrichment script asks the model to produce.
 * Subset of TheoryV2Schema; the script merges it onto the existing entry and stamps
 * `schemaVersion: 2 + lastUpdated`.
 */
export const TheoryEnrichmentSchema = z.object({
  factCheckNoteDe: z.string().min(20),
  factCheckNoteEn: z.string().min(20),
  whyItSpreadsDe: z.string().min(20),
  whyItSpreadsEn: z.string().min(20),
  counterArgumentsDe: z.array(z.string().min(10)).min(2).max(5),
  counterArgumentsEn: z.array(z.string().min(10)).min(2).max(5),
  harmLevel: z.enum(['NEGLIGIBLE', 'INDIVIDUAL', 'COMMUNITY', 'DEMOCRATIC', 'EXISTENTIAL']),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
  suggestedSources: z.array(
    z.object({
      url: z.string().url(),
      titleDe: z.string().min(1),
      titleEn: z.string().min(1),
      publisher: z.string().optional(),
    }),
  ).min(0).max(8),
});

export type ValidatedTheoryV2 = z.infer<typeof TheoryV2Schema>;
export type ValidatedTheoryEnrichment = z.infer<typeof TheoryEnrichmentSchema>;

/**
 * Strict-validate a Theory entry. Returns null on failure with no fallback —
 * callers (editor, shape tests) should surface field errors to the user/CI.
 */
export function validateTheoryV2(data: unknown): ValidatedTheoryV2 | null {
  const result = TheoryV2Schema.safeParse(data);
  return result.success ? result.data : null;
}

/**
 * Validate AI enrichment output and sanitize all string outputs against XSS.
 */
export function validateTheoryEnrichment(data: unknown): ValidatedTheoryEnrichment | null {
  const result = TheoryEnrichmentSchema.safeParse(data);
  if (!result.success) return null;
  return {
    ...result.data,
    factCheckNoteDe: sanitizeAIOutput(result.data.factCheckNoteDe),
    factCheckNoteEn: sanitizeAIOutput(result.data.factCheckNoteEn),
    whyItSpreadsDe: sanitizeAIOutput(result.data.whyItSpreadsDe),
    whyItSpreadsEn: sanitizeAIOutput(result.data.whyItSpreadsEn),
    counterArgumentsDe: result.data.counterArgumentsDe.map(sanitizeAIOutput),
    counterArgumentsEn: result.data.counterArgumentsEn.map(sanitizeAIOutput),
  };
}

// --- Provider Response Schema ---

export const ProviderResponseSchema = z.object({
  text: z.string(),
  provider: z.enum(['gemini', 'xai', 'anthropic', 'openrouter', 'ollama', 'chrome']),
  model: z.string(),
});

export function validateProviderResponse(data: unknown): z.infer<typeof ProviderResponseSchema> | null {
  const result = ProviderResponseSchema.safeParse(data);
  if (result.success) {
    return {
      ...result.data,
      text: sanitizeAIOutput(result.data.text),
    };
  }
  return null;
}

// --- Generic JSON Response Validator ---
