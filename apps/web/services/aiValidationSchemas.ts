/**
 * Zod Schemas for all AI Responses
 * 
 * Provides runtime validation for every AI response shape.
 * Ensures type safety even when the AI returns malformed data.
 * Each schema has a safe parse function that returns validated data or a fallback.
 */
import { z } from 'zod';
import { sanitizeAIOutput, sanitizeToPlainText } from './aiGuardService';

// --- Theory Analysis Schema ---

// The URL is intentionally not parsed: model-supplied URLs are never used as links (#147).
const SourceEntrySchema = z.union([z.string(), z.object({ title: z.string() })]);

export const TheoryAnalysisSchema = z.object({
  fullDescription: z.string().default('No description available.'),
  originStory: z.string().default('Origin unknown.'),
  debunking: z.string().default('No debunking data.'),
  scientificConsensus: z.string().default('No consensus data.'),
  // Tolerant per entry: one bad source must not discard the whole analysis.
  sources: z.array(z.unknown()).catch([]).transform((entries) =>
    entries.flatMap((entry) => {
      const parsed = SourceEntrySchema.safeParse(entry);
      return parsed.success ? [parsed.data] : [];
    })
  ),
});

export type ValidatedTheoryAnalysis = z.infer<typeof TheoryAnalysisSchema>;

/**
 * Validate and sanitize theory analysis response
 */
export function validateTheoryAnalysis(data: unknown): ValidatedTheoryAnalysis {
  const result = TheoryAnalysisSchema.safeParse(data);
  if (result.success) {
    return {
      ...result.data,
      fullDescription: sanitizeAIOutput(result.data.fullDescription),
      originStory: sanitizeAIOutput(result.data.originStory),
      debunking: sanitizeAIOutput(result.data.debunking),
      scientificConsensus: sanitizeAIOutput(result.data.scientificConsensus),
    };
  }
  // Return safe defaults on validation failure
  return {
    fullDescription: 'Analysis format error — data could not be validated.',
    originStory: '-',
    debunking: '-',
    scientificConsensus: '-',
    sources: [],
  };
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

export function validateSatireResponse(data: unknown): ValidatedSatireResponse {
  const result = SatireResponseSchema.safeParse(data);
  if (result.success) {
    return {
      title: sanitizeToPlainText(result.data.title),
      content: sanitizeAIOutput(result.data.content),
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
});

export const RelatedTheoryLinkSchema = z.object({
  id: z.string().min(1),
  relation: z.enum(['PARENT', 'CHILD', 'SIBLING', 'CONTRADICTS', 'EVOLVED_FROM']),
  weight: z.number().min(0).max(100),
});

/**
 * Full Theory schema (v1 + v2 fields). All v2 fields are optional so a v1 entry
 * (`schemaVersion: 1` or undefined) still validates. AI enrichment output is
 * validated against TheoryEnrichmentSchema below, which is a subset.
 */
export const TheoryV2Schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  shortDescription: z.string().min(1),
  category: z.string().min(1),
  dangerLevel: z.string().min(1),
  popularity: z.number().min(0).max(100),
  originYear: z.string().optional(),
  tags: z.array(z.string()).default([]),
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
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
  provider: z.enum(['gemini', 'xai', 'anthropic', 'ollama', 'local', 'chrome']),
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

/**
 * Attempt to parse and validate arbitrary JSON from AI against a Zod schema.
 * Returns the validated object or null.
 */
export function validateAIJson<T>(
  rawText: string,
  schema: z.ZodType<T>,
  cleanFn?: (text: string) => string
): T | null {
  try {
    const cleaned = cleanFn ? cleanFn(rawText) : rawText;
    const parsed = JSON.parse(cleaned);
    const result = schema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
