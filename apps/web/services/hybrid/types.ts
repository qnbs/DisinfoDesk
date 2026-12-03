import type { AIProvider, Language } from '../../types';

/**
 * Shared Local-first Hybrid Intelligence contracts (#431, #432, #433, #443).
 * Coordinates deterministic heuristics, local endpoints, browser-native AI, and cloud providers
 * through a single typed vocabulary without introducing a second orchestrator.
 */

export const HYBRID_SCHEMA_VERSION = 1 as const;
export const EVIDENCE_RULE_VERSIONS = { basic: 'evidence-claim-basic-v1', advanced: 'evidence-claim-adv-v1' } as const;

export const HYBRID_TASK_IDS = [
  'analyzeTheory',
  'debunkChat',
  'enhanceTheory',
  'generateSatire',
  'analyzeMedia',
  'searchCatalog',
  'generateImage',
  'liveAudioSession',
] as const;

export type HybridTaskId = (typeof HYBRID_TASK_IDS)[number];

export const HYBRID_EXECUTION_MODES = [
  'selected-provider',
  'local-only',
  'heuristics-only',
  'eco',
  'opt-in-hybrid',
] as const;

export type HybridExecutionMode = (typeof HYBRID_EXECUTION_MODES)[number];

export const HYBRID_ENGINE_KINDS = [
  'cloud-api',
  'local-endpoint',
  'browser-builtin',
  'deterministic-heuristic',
  'cached-evidence',
  'unavailable',
] as const;

export type HybridEngineKind = (typeof HYBRID_ENGINE_KINDS)[number];

export type HeuristicTier = 'basic' | 'advanced';

export type EndpointLocality = 'loopback' | 'lan-or-remote' | 'invalid';

export const HYBRID_FAILURE_CATEGORIES = [
  'user-abort',
  'invalid-input',
  'auth',
  'quota',
  'timeout',
  'offline',
  'unsupported',
  'malformed-output',
  'unknown',
] as const;

export type HybridFailureCategory = (typeof HYBRID_FAILURE_CATEGORIES)[number];

export type RetrievalMode = 'none' | 'local-lexical' | 'curated-catalog' | 'grounded-web' | 'cached';

/** Extended provider identifier ready for upcoming direct OpenAI (#397) and OpenRouter (#320) adapters. */
export type ExtendedProviderId = AIProvider | 'openai' | 'openrouter' | 'heuristic';

export interface EngineCapability {
  engine: HybridEngineKind;
  providerId: ExtendedProviderId;
  supportedTasks: readonly HybridTaskId[];
  supportsStreaming: boolean;
  requiresNetwork: boolean;
  requiresApiKey: boolean;
  onDevice: boolean;
  locality?: EndpointLocality;
}

export interface HybridResultEnvelope<T> {
  schemaVersion: typeof HYBRID_SCHEMA_VERSION;
  taskId: HybridTaskId;
  requestedMode: HybridExecutionMode;
  requestedEngine: HybridEngineKind;
  actualEngine: HybridEngineKind;
  providerId: ExtendedProviderId;
  modelOrRuleVersion: string;
  tier?: HeuristicTier;
  retrievalMode: RetrievalMode;
  sourceIds: string[];
  fallbackReason?: HybridFailureCategory | 'policy-local-only' | 'policy-heuristics-only' | 'policy-eco' | 'unregistered-task';
  abstained: boolean;
  limitations: string[];
  timestamp: number;
  data: T | null;
}

export interface HeuristicExecutionContext {
  language: Language;
  signal?: AbortSignal;
  requestedMode?: HybridExecutionMode;
  requestedEngine?: HybridEngineKind;
  fallbackReason?: HybridResultEnvelope<unknown>['fallbackReason'];
}

export interface HeuristicTaskOutcome<T> {
  data: T | null;
  abstained: boolean;
  sourceIds: string[];
  retrievalMode: RetrievalMode;
  limitations: string[];
}

export interface HeuristicTaskDefinition<TInput = unknown, TOutput = unknown> {
  taskId: HybridTaskId;
  tier: HeuristicTier;
  ruleVersion: string;
  maxInputChars: number;
  supportedLocales: readonly Language[];
  estimateInputChars?: (input: TInput) => number;
  execute: (input: TInput, ctx: HeuristicExecutionContext) => HeuristicTaskOutcome<TOutput>;
}

const VALID_TASK_SET: ReadonlySet<string> = new Set(HYBRID_TASK_IDS);
const VALID_ENGINE_SET: ReadonlySet<string> = new Set(HYBRID_ENGINE_KINDS);
const VALID_MODE_SET: ReadonlySet<string> = new Set(HYBRID_EXECUTION_MODES);

const ENVELOPE_RULES: ReadonlyArray<{
  invalid: (envelope: HybridResultEnvelope<unknown>) => boolean;
  message: (envelope: HybridResultEnvelope<unknown>) => string;
}> = [
  {
    invalid: (e) => e.schemaVersion !== HYBRID_SCHEMA_VERSION,
    message: (e) => `Unsupported schemaVersion: ${String(e.schemaVersion)}`,
  },
  {
    invalid: (e) => !VALID_TASK_SET.has(e.taskId),
    message: (e) => `Unknown taskId: ${String(e.taskId)}`,
  },
  {
    invalid: (e) => !VALID_MODE_SET.has(e.requestedMode),
    message: (e) => `Unknown requestedMode: ${String(e.requestedMode)}`,
  },
  {
    invalid: (e) => !VALID_ENGINE_SET.has(e.requestedEngine),
    message: () => 'Invalid requestedEngine',
  },
  {
    invalid: (e) => !VALID_ENGINE_SET.has(e.actualEngine),
    message: () => 'Invalid actualEngine',
  },
  {
    invalid: (e) => e.abstained && e.data !== null,
    message: () => 'Abstained result envelope must have data === null',
  },
  {
    invalid: (e) => !e.abstained && e.actualEngine === 'unavailable',
    message: () => 'Unavailable engine must set abstained === true',
  },
  {
    invalid: (e) => e.actualEngine === 'deterministic-heuristic' && e.limitations.length === 0,
    message: () => 'Deterministic heuristic results must disclose at least one limitation',
  },
];

/** Runtime contract check rejecting invalid task/engine/abstention combinations (#432). */
export function validateHybridEnvelope<T>(envelope: HybridResultEnvelope<T>): string[] {
  return ENVELOPE_RULES.filter((rule) => rule.invalid(envelope)).map((rule) => rule.message(envelope));
}

export function createAbortError(message = 'Operation aborted by user'): Error {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

export function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const name = 'name' in error ? String((error as { name?: unknown }).name) : '';
  return name === 'AbortError';
}
