import {
  HYBRID_SCHEMA_VERSION,
  createAbortError,
  isAbortError,
  type HeuristicExecutionContext,
  type HeuristicTaskDefinition,
  type HeuristicTier,
  type HybridResultEnvelope,
  type HybridTaskId,
} from './types';

/**
 * Typed per-operation deterministic heuristic task registry (#433).
 *
 * Pure, bounded-input, deterministic functions keyed by stable `HybridTaskId` + `HeuristicTier`.
 * Unregistered tasks explicitly abstain (`abstained: true`, `data: null`) rather than fabricating
 * generic responses. Aborted signals always throw `AbortError` instead of falling back.
 */

const DEFAULT_LIMITATION_NOTE =
  'Deterministic local rule output — not AI model inference and not a factual truth detector.';

function defaultEstimateInputChars(input: unknown): number {
  if (typeof input === 'string') return input.length;
  try {
    const serialized = JSON.stringify(input ?? '');
    return typeof serialized === 'string' ? serialized.length : Number.POSITIVE_INFINITY;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

export interface HeuristicRegistry {
  register<TInput, TOutput>(definition: HeuristicTaskDefinition<TInput, TOutput>): void;
  unregister(taskId: HybridTaskId, tier?: HeuristicTier): void;
  has(taskId: HybridTaskId, tier?: HeuristicTier): boolean;
  listRegistered(): Array<{ taskId: HybridTaskId; tier: HeuristicTier; ruleVersion: string }>;
  run<TInput, TOutput>(
    taskId: HybridTaskId,
    input: TInput,
    ctx: HeuristicExecutionContext,
    preferredTier?: HeuristicTier,
  ): HybridResultEnvelope<TOutput>;
}

function resolveHandler(
  byTier: Map<HeuristicTier, HeuristicTaskDefinition>,
  preferredTier: HeuristicTier,
): HeuristicTaskDefinition | undefined {
  const fallbackTier: HeuristicTier = preferredTier === 'advanced' ? 'basic' : 'advanced';
  return byTier.get(preferredTier) ?? byTier.get(fallbackTier);
}

function buildAbstentionEnvelope<TOutput>(
  taskId: HybridTaskId,
  ctx: HeuristicExecutionContext,
  reason: HybridResultEnvelope<TOutput>['fallbackReason'],
  limitation: string,
  ruleVersion = 'none',
): HybridResultEnvelope<TOutput> {
  return {
    schemaVersion: HYBRID_SCHEMA_VERSION,
    taskId,
    requestedMode: ctx.requestedMode ?? 'heuristics-only',
    requestedEngine: ctx.requestedEngine ?? 'deterministic-heuristic',
    actualEngine: 'unavailable',
    providerId: 'heuristic',
    modelOrRuleVersion: ruleVersion,
    retrievalMode: 'none',
    sourceIds: [],
    fallbackReason: reason,
    abstained: true,
    limitations: [limitation],
    timestamp: Date.now(),
    data: null,
  };
}

function buildOutcomeEnvelope<TOutput>(
  taskId: HybridTaskId,
  ctx: HeuristicExecutionContext,
  handler: HeuristicTaskDefinition,
  outcome: ReturnType<HeuristicTaskDefinition['execute']>,
): HybridResultEnvelope<TOutput> {
  const limitations = outcome.limitations.length > 0 ? outcome.limitations : [DEFAULT_LIMITATION_NOTE];
  return {
    schemaVersion: HYBRID_SCHEMA_VERSION,
    taskId,
    requestedMode: ctx.requestedMode ?? 'heuristics-only',
    requestedEngine: ctx.requestedEngine ?? 'deterministic-heuristic',
    actualEngine: outcome.abstained ? 'unavailable' : 'deterministic-heuristic',
    providerId: 'heuristic',
    modelOrRuleVersion: handler.ruleVersion,
    tier: handler.tier,
    retrievalMode: outcome.retrievalMode,
    sourceIds: [...outcome.sourceIds],
    fallbackReason: ctx.fallbackReason,
    abstained: outcome.abstained,
    limitations,
    timestamp: Date.now(),
    data: outcome.abstained ? null : (outcome.data as TOutput | null),
  };
}

function preflightHandler<TInput, TOutput>(
  taskId: HybridTaskId,
  input: TInput,
  ctx: HeuristicExecutionContext,
  handler: HeuristicTaskDefinition,
): HybridResultEnvelope<TOutput> | null {
  if (!handler.supportedLocales.includes(ctx.language)) {
    return buildAbstentionEnvelope<TOutput>(
      taskId,
      ctx,
      'unsupported',
      `Locale "${ctx.language}" is not supported by heuristic "${taskId}" (${handler.ruleVersion}).`,
      handler.ruleVersion,
    );
  }
  const size = (handler.estimateInputChars ?? defaultEstimateInputChars)(input);
  if (size > handler.maxInputChars) {
    return buildAbstentionEnvelope<TOutput>(
      taskId,
      ctx,
      'invalid-input',
      `Input exceeds bounded limit (${size} > ${handler.maxInputChars} chars) for "${taskId}".`,
      handler.ruleVersion,
    );
  }
  return null;
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw createAbortError();
  }
}

function safeExecuteHandler<TInput, TOutput>(
  taskId: HybridTaskId,
  input: TInput,
  ctx: HeuristicExecutionContext,
  handler: HeuristicTaskDefinition,
): HybridResultEnvelope<TOutput> {
  try {
    const outcome = handler.execute(input, ctx);
    assertNotAborted(ctx.signal);
    return buildOutcomeEnvelope<TOutput>(taskId, ctx, handler, outcome);
  } catch (error) {
    assertNotAborted(ctx.signal);
    if (isAbortError(error)) {
      throw createAbortError();
    }
    return buildAbstentionEnvelope<TOutput>(
      taskId,
      ctx,
      'unsupported',
      `Deterministic heuristic "${taskId}" (${handler.ruleVersion}) failed safely and abstained.`,
      handler.ruleVersion,
    );
  }
}

class DeterministicHeuristicRegistry implements HeuristicRegistry {
  private readonly store = new Map<HybridTaskId, Map<HeuristicTier, HeuristicTaskDefinition>>();

  register<TInput, TOutput>(definition: HeuristicTaskDefinition<TInput, TOutput>): void {
    if (!definition.ruleVersion.trim()) {
      throw new Error(`Heuristic task "${definition.taskId}" must declare a non-empty ruleVersion.`);
    }
    if (!Number.isFinite(definition.maxInputChars) || definition.maxInputChars <= 0) {
      throw new Error(`Heuristic task "${definition.taskId}" must declare a positive maxInputChars bound.`);
    }
    const byTier = this.store.get(definition.taskId) ?? new Map<HeuristicTier, HeuristicTaskDefinition>();
    byTier.set(definition.tier, definition as HeuristicTaskDefinition);
    this.store.set(definition.taskId, byTier);
  }

  unregister(taskId: HybridTaskId, tier?: HeuristicTier): void {
    if (!tier) {
      this.store.delete(taskId);
      return;
    }
    const byTier = this.store.get(taskId);
    byTier?.delete(tier);
    if (byTier && byTier.size === 0) this.store.delete(taskId);
  }

  has(taskId: HybridTaskId, tier?: HeuristicTier): boolean {
    const byTier = this.store.get(taskId);
    if (!byTier || byTier.size === 0) return false;
    return tier ? byTier.has(tier) : true;
  }

  listRegistered(): Array<{ taskId: HybridTaskId; tier: HeuristicTier; ruleVersion: string }> {
    const items: Array<{ taskId: HybridTaskId; tier: HeuristicTier; ruleVersion: string }> = [];
    for (const [taskId, byTier] of this.store.entries()) {
      for (const [tier, def] of byTier.entries()) {
        items.push({ taskId, tier, ruleVersion: def.ruleVersion });
      }
    }
    return items.sort((a, b) => a.taskId.localeCompare(b.taskId) || a.tier.localeCompare(b.tier));
  }

  run<TInput, TOutput>(
    taskId: HybridTaskId,
    input: TInput,
    ctx: HeuristicExecutionContext,
    preferredTier: HeuristicTier = 'advanced',
  ): HybridResultEnvelope<TOutput> {
    if (ctx.signal?.aborted) {
      throw createAbortError();
    }
    const byTier = this.store.get(taskId);
    const handler = byTier ? resolveHandler(byTier, preferredTier) : undefined;
    if (!handler) {
      return buildAbstentionEnvelope<TOutput>(
        taskId,
        ctx,
        'unregistered-task',
        `No deterministic heuristic handler is registered for "${taskId}".`,
      );
    }
    const rejected = preflightHandler<TInput, TOutput>(taskId, input, ctx, handler);
    if (rejected) {
      return rejected;
    }
    return safeExecuteHandler<TInput, TOutput>(taskId, input, ctx, handler);
  }
}

export function createHeuristicRegistry(): HeuristicRegistry {
  return new DeterministicHeuristicRegistry();
}

/** Shared application-wide deterministic task registry singleton. */
export const heuristicRegistry: HeuristicRegistry = createHeuristicRegistry();
