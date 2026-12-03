import type { Language } from '../../types';
import { heuristicRegistry, type HeuristicRegistry } from './heuristicRegistry';
import {
  HYBRID_SCHEMA_VERSION,
  createAbortError,
  isAbortError,
  type EndpointLocality,
  type ExtendedProviderId,
  type HeuristicTier,
  type HybridEngineKind,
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

const CLOUD_PROVIDERS: ReadonlySet<ExtendedProviderId> = new Set([
  'gemini',
  'xai',
  'anthropic',
  'openai',
  'openrouter',
]);

const FALLBACK_ELIGIBLE_FAILURES: ReadonlySet<HybridFailureCategory> = new Set([
  'offline',
  'timeout',
  'unsupported',
  'malformed-output',
  'quota',
  'auth',
]);

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export function classifyEndpointLocality(endpoint?: string): EndpointLocality {
  if (!endpoint?.trim()) return 'invalid';
  try {
    const parsed = new URL(endpoint.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return 'invalid';
    return LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase()) ? 'loopback' : 'lan-or-remote';
  } catch {
    return 'invalid';
  }
}

export function classifyEngineKind(provider: ExtendedProviderId): HybridEngineKind {
  if (provider === 'heuristic') return 'deterministic-heuristic';
  if (provider === 'chrome') return 'browser-builtin';
  if (provider === 'ollama') return 'local-endpoint';
  if (CLOUD_PROVIDERS.has(provider)) return 'cloud-api';
  return 'unavailable';
}

export function isCloudProvider(provider: ExtendedProviderId): boolean {
  return CLOUD_PROVIDERS.has(provider);
}

const FAILURE_MATCHERS: ReadonlyArray<readonly [RegExp, HybridFailureCategory]> = [
  [/\b(abort|cancelled|canceled)\b/, 'user-abort'],
  [/\b(401|403|api[_ ]?key|unauthorized|invalid[_ ]?key|auth)\b/, 'auth'],
  [/\b(429|quota|rate[_ ]?limit|insufficient[_ ]?quota|billing)\b/, 'quota'],
  [/\b(timeout|timed out|etimedout|504|408)\b/, 'timeout'],
  [/\b(network|failed to fetch|offline|enotfound|econnrefused)\b/, 'offline'],
  [/\b(invalid[_ ]?input|too large|validation failed|bad request|400)\b/, 'invalid-input'],
  [/\b(json|parse|schema|malformed|unexpected token)\b/, 'malformed-output'],
  [/\b(unsupported|not supported|gemini_only|unavailable|not available)\b/, 'unsupported'],
];

/** Classify provider errors deterministically without leaking secrets or raw payloads. */
export function classifyProviderFailure(error: unknown, isOnline = true): HybridFailureCategory {
  if (isAbortError(error)) return 'user-abort';
  if (!isOnline) return 'offline';
  const lower = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return FAILURE_MATCHERS.find(([pattern]) => pattern.test(lower))?.[1] ?? 'unsupported';
}

export function shouldFallbackToHeuristic(
  mode: HybridExecutionMode,
  failure: HybridFailureCategory,
): boolean {
  if (failure === 'user-abort' || failure === 'invalid-input') return false;
  if (mode === 'opt-in-hybrid') return FALLBACK_ELIGIBLE_FAILURES.has(failure);
  if (mode === 'local-only' || mode === 'eco') return FALLBACK_ELIGIBLE_FAILURES.has(failure);
  return false;
}

export interface ExecutionPlan {
  primary: 'provider' | 'heuristic' | 'abstain';
  requestedEngine: HybridEngineKind;
  allowHeuristicFallback: boolean;
  preferredTier: HeuristicTier;
  policyReason?: HybridResultEnvelope<unknown>['fallbackReason'];
}

export function resolveExecutionPlan(params: {
  mode: HybridExecutionMode;
  provider: ExtendedProviderId;
  hasHeuristic: boolean;
}): ExecutionPlan {
  const { mode, provider, hasHeuristic } = params;
  const requestedEngine = classifyEngineKind(provider);

  if (mode === 'heuristics-only') {
    return {
      primary: hasHeuristic ? 'heuristic' : 'abstain',
      requestedEngine: 'deterministic-heuristic',
      allowHeuristicFallback: false,
      preferredTier: 'advanced',
      policyReason: 'policy-heuristics-only',
    };
  }

  if (mode === 'eco') {
    return {
      primary: hasHeuristic ? 'heuristic' : !isCloudProvider(provider) ? 'provider' : 'abstain',
      requestedEngine: hasHeuristic ? 'deterministic-heuristic' : requestedEngine,
      allowHeuristicFallback: hasHeuristic,
      preferredTier: 'basic',
      policyReason: 'policy-eco',
    };
  }

  if (mode === 'local-only' && isCloudProvider(provider)) {
    return {
      primary: hasHeuristic ? 'heuristic' : 'abstain',
      requestedEngine,
      allowHeuristicFallback: false,
      preferredTier: 'advanced',
      policyReason: 'policy-local-only',
    };
  }

  return {
    primary: 'provider',
    requestedEngine,
    allowHeuristicFallback: (mode === 'opt-in-hybrid' || mode === 'local-only') && hasHeuristic,
    preferredTier: 'advanced',
  };
}

export interface ExecuteHybridPolicyOptions<TInput, TOutput> {
  taskId: HybridTaskId;
  mode: HybridExecutionMode;
  provider: ExtendedProviderId;
  language: Language;
  input: TInput;
  signal?: AbortSignal;
  isOnline?: boolean;
  registry?: HeuristicRegistry;
  runProvider: (signal?: AbortSignal) => Promise<{
    data: TOutput;
    model: string;
    sourceIds?: string[];
    retrievalMode?: RetrievalMode;
    limitations?: string[];
  }>;
}

/**
 * Unified policy execution seam for `aiOrchestrationService` and `chatRoutingService` (#433).
 * Throws `AbortError` on user cancellation; otherwise returns a typed `HybridResultEnvelope`.
 */
export async function executeWithHybridPolicy<TInput, TOutput>(
  options: ExecuteHybridPolicyOptions<TInput, TOutput>,
): Promise<HybridResultEnvelope<TOutput>> {
  const {
    taskId,
    mode,
    provider,
    language,
    input,
    signal,
    isOnline = true,
    registry = heuristicRegistry,
    runProvider,
  } = options;

  if (signal?.aborted) {
    throw createAbortError();
  }

  const plan = resolveExecutionPlan({ mode, provider, hasHeuristic: registry.has(taskId) });

  if (plan.primary === 'heuristic' || plan.primary === 'abstain') {
    return registry.run<TInput, TOutput>(
      taskId,
      input,
      {
        language,
        signal,
        requestedMode: mode,
        requestedEngine: plan.requestedEngine,
        fallbackReason: plan.policyReason,
      },
      plan.preferredTier,
    );
  }

  try {
    const providerResult = await runProvider(signal);
    if (signal?.aborted) {
      throw createAbortError();
    }
    return {
      schemaVersion: HYBRID_SCHEMA_VERSION,
      taskId,
      requestedMode: mode,
      requestedEngine: plan.requestedEngine,
      actualEngine: plan.requestedEngine,
      providerId: provider,
      modelOrRuleVersion: providerResult.model,
      retrievalMode: providerResult.retrievalMode ?? 'none',
      sourceIds: [...(providerResult.sourceIds ?? [])],
      abstained: false,
      limitations: [...(providerResult.limitations ?? [])],
      timestamp: Date.now(),
      data: providerResult.data,
    };
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      throw createAbortError();
    }
    const failure = classifyProviderFailure(error, isOnline);
    if (plan.allowHeuristicFallback && shouldFallbackToHeuristic(mode, failure)) {
      return registry.run<TInput, TOutput>(
        taskId,
        input,
        {
          language,
          signal,
          requestedMode: mode,
          requestedEngine: plan.requestedEngine,
          fallbackReason: failure,
        },
        plan.preferredTier,
      );
    }
    return {
      schemaVersion: HYBRID_SCHEMA_VERSION,
      taskId,
      requestedMode: mode,
      requestedEngine: plan.requestedEngine,
      actualEngine: 'unavailable',
      providerId: provider,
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
}
