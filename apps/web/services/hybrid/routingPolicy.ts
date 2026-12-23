import { resolveExecutionPlan, type ExecutionPlan } from './executionPlan';
export { classifyEndpointLocality, classifyEngineKind, isCloudProvider, isOffDeviceTarget, resolveExecutionPlan } from './executionPlan';
export type { ExecutionPlan, ResolveExecutionPlanParams } from './executionPlan';

import type { Language } from '../../types';
import { heuristicRegistry, type HeuristicRegistry } from './heuristicRegistry';
import {
  HYBRID_SCHEMA_VERSION,
  createAbortError,
  isAbortError,
  type EndpointLocality,
  type ExtendedProviderId,
  type HybridExecutionMode,
  type HybridFailureCategory,
  type HybridResultEnvelope,
  type HybridTaskId,
  type RetrievalMode,
} from './types';

/**
 * Deterministic fallback routing policy (#433).
 *
 * Guarantees:
 * - Zero network calls in `heuristics-only` mode.
 * - Zero automatic cloud escalation in `local-only`, `heuristics-only`, or `eco` modes.
 * - Zero fallback after `user-abort` or `invalid-input`.
 * - Honest locality distinction between loopback and LAN/remote endpoints (never mislabels remote Ollama as on-device).
 */

const FALLBACK_ELIGIBLE_FAILURES: ReadonlySet<HybridFailureCategory> = new Set([
  'offline',
  'timeout',
  'unsupported',
  'malformed-output',
  'quota',
  'auth',
]);

const FALLBACK_MODES: ReadonlySet<HybridExecutionMode> = new Set([
  'opt-in-hybrid',
  'local-only',
  'eco',
]);

const FAILURE_MATCHERS: ReadonlyArray<readonly [RegExp, HybridFailureCategory]> = [
  [/\b(abort|cancelled|canceled)\b/, 'user-abort'],
  [/\b(401|403|api[_ ]?key|unauthorized|invalid[_ ]?key|auth|provider_key_rejected)\b/, 'auth'],
  [/\b(429|quota|rate[_ ]?limit|rate_limit_exceeded|insufficient[_ ]?quota|billing|provider_quota)\b/, 'quota'],
  [/\b(timeout|timed out|etimedout|504|408)\b/, 'timeout'],
  [/\b(network|failed to fetch|offline|enotfound|econnrefused)\b/, 'offline'],
  [/\b(invalid[_ ]?input|too large|validation failed|bad request|400)\b/, 'invalid-input'],
  [/\b(json|parse|schema|malformed|unexpected token)\b/, 'malformed-output'],
  [/\b(unsupported|not supported|image_gemini_only|provider_model_not_found|model_unavailable|unavailable|not available)\b/, 'unsupported'],
];

/** Classify provider errors deterministically without leaking secrets or raw payloads. */
export function classifyProviderFailure(error: unknown, isOnline = true): HybridFailureCategory {
  if (isAbortError(error)) return 'user-abort';
  const lower = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  const matched = FAILURE_MATCHERS.find(([pattern]) => pattern.test(lower))?.[1];
  if (matched === 'user-abort' || matched === 'invalid-input') return matched;
  if (!isOnline) return 'offline';
  return matched ?? 'unknown';
}

export function shouldFallbackToHeuristic(
  mode: HybridExecutionMode,
  failure: HybridFailureCategory,
): boolean {
  return FALLBACK_MODES.has(mode) && FALLBACK_ELIGIBLE_FAILURES.has(failure);
}

export interface ProviderExecutionResult<TOutput> {
  data: TOutput;
  model: string;
  sourceIds?: string[];
  retrievalMode?: RetrievalMode;
  limitations?: string[];
}

export interface ExecuteHybridPolicyOptions<TInput, TOutput> {
  taskId: HybridTaskId;
  mode: HybridExecutionMode;
  provider: ExtendedProviderId;
  language: Language;
  input: TInput;
  signal?: AbortSignal;
  isOnline?: boolean;
  endpoint?: string;
  model?: string;
  endpointLocality?: EndpointLocality;
  registry?: HeuristicRegistry;
  runProvider: (signal?: AbortSignal) => Promise<ProviderExecutionResult<TOutput>>;
}

function buildProviderEnvelope<TInput, TOutput>(
  options: ExecuteHybridPolicyOptions<TInput, TOutput>,
  plan: ExecutionPlan,
  result: ProviderExecutionResult<TOutput>,
): HybridResultEnvelope<TOutput> {
  return {
    schemaVersion: HYBRID_SCHEMA_VERSION,
    taskId: options.taskId,
    requestedMode: options.mode,
    requestedEngine: plan.requestedEngine,
    actualEngine: plan.requestedEngine,
    providerId: options.provider,
    modelOrRuleVersion: result.model,
    retrievalMode: result.retrievalMode ?? 'none',
    sourceIds: [...(result.sourceIds ?? [])],
    abstained: false,
    limitations: [...(result.limitations ?? [])],
    timestamp: Date.now(),
    data: result.data,
  };
}

function buildUnavailableEnvelope<TInput, TOutput>(
  options: ExecuteHybridPolicyOptions<TInput, TOutput>,
  plan: ExecutionPlan,
  failure: HybridFailureCategory,
): HybridResultEnvelope<TOutput> {
  return {
    schemaVersion: HYBRID_SCHEMA_VERSION,
    taskId: options.taskId,
    requestedMode: options.mode,
    requestedEngine: plan.requestedEngine,
    actualEngine: 'unavailable',
    providerId: options.provider,
    modelOrRuleVersion: 'unavailable',
    retrievalMode: 'none',
    sourceIds: [],
    fallbackReason: failure,
    abstained: true,
    limitations: [`Execution failed (${failure}); no silent escalation was performed.`],
    timestamp: Date.now(),
    data: null,
  };
}

function runHeuristicForPlan<TInput, TOutput>(
  options: ExecuteHybridPolicyOptions<TInput, TOutput>,
  registry: HeuristicRegistry,
  plan: ExecutionPlan,
  fallbackReason: HybridResultEnvelope<unknown>['fallbackReason'],
): HybridResultEnvelope<TOutput> {
  return registry.run<TInput, TOutput>(
    options.taskId,
    options.input,
    {
      language: options.language,
      signal: options.signal,
      requestedMode: options.mode,
      requestedEngine: plan.requestedEngine,
      fallbackReason,
    },
    plan.preferredTier,
  );
}

function resolveProviderError<TInput, TOutput>(
  options: ExecuteHybridPolicyOptions<TInput, TOutput>,
  registry: HeuristicRegistry,
  plan: ExecutionPlan,
  error: unknown,
): HybridResultEnvelope<TOutput> {
  if (options.signal?.aborted || isAbortError(error)) {
    throw createAbortError();
  }
  const failure = classifyProviderFailure(error, options.isOnline ?? true);
  if (plan.allowHeuristicFallback && shouldFallbackToHeuristic(options.mode, failure)) {
    return runHeuristicForPlan(options, registry, plan, failure);
  }
  return buildUnavailableEnvelope(options, plan, failure);
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError();
  }
}

async function invokeProvider<TInput, TOutput>(
  options: ExecuteHybridPolicyOptions<TInput, TOutput>,
  registry: HeuristicRegistry,
  plan: ExecutionPlan,
): Promise<HybridResultEnvelope<TOutput>> {
  try {
    const providerResult = await options.runProvider(options.signal);
    assertNotAborted(options.signal);
    return buildProviderEnvelope(options, plan, providerResult);
  } catch (error) {
    return resolveProviderError(options, registry, plan, error);
  }
}

/**
 * Unified policy execution seam for `aiOrchestrationService` and `chatRoutingService` (#433).
 * Throws `AbortError` on user cancellation; otherwise returns a typed `HybridResultEnvelope`.
 */
export async function executeWithHybridPolicy<TInput, TOutput>(
  options: ExecuteHybridPolicyOptions<TInput, TOutput>,
): Promise<HybridResultEnvelope<TOutput>> {
  assertNotAborted(options.signal);
  const registry = options.registry ?? heuristicRegistry;
  const plan = resolveExecutionPlan({
    taskId: options.taskId,
    model: options.model,
    mode: options.mode,
    provider: options.provider,
    hasHeuristic: registry.has(options.taskId),
    endpoint: options.endpoint,
    endpointLocality: options.endpointLocality,
  });

  if (plan.primary !== 'provider') {
    return runHeuristicForPlan(options, registry, plan, plan.policyReason);
  }
  return invokeProvider(options, registry, plan);
}
