import {
  HYBRID_SCHEMA_VERSION,
  createAbortError,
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
    return JSON.stringify(input ?? '').length;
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

export function createHeuristicRegistry(): HeuristicRegistry {
  const store = new Map<HybridTaskId, Map<HeuristicTier, HeuristicTaskDefinition>>();

  return {
    register<TInput, TOutput>(definition: HeuristicTaskDefinition<TInput, TOutput>): void {
      if (!definition.ruleVersion.trim()) {
        throw new Error(`Heuristic task "${definition.taskId}" must declare a non-empty ruleVersion.`);
      }
      if (!Number.isFinite(definition.maxInputChars) || definition.maxInputChars <= 0) {
        throw new Error(`Heuristic task "${definition.taskId}" must declare a positive maxInputChars bound.`);
      }
      const byTier = store.get(definition.taskId) ?? new Map<HeuristicTier, HeuristicTaskDefinition>();
      byTier.set(definition.tier, definition as HeuristicTaskDefinition);
      store.set(definition.taskId, byTier);
    },

    unregister(taskId: HybridTaskId, tier?: HeuristicTier): void {
      if (!tier) {
        store.delete(taskId);
        return;
      }
      const byTier = store.get(taskId);
      byTier?.delete(tier);
      if (byTier && byTier.size === 0) store.delete(taskId);
    },

    has(taskId: HybridTaskId, tier?: HeuristicTier): boolean {
      const byTier = store.get(taskId);
      if (!byTier || byTier.size === 0) return false;
      return tier ? byTier.has(tier) : true;
    },

    listRegistered(): Array<{ taskId: HybridTaskId; tier: HeuristicTier; ruleVersion: string }> {
      const items: Array<{ taskId: HybridTaskId; tier: HeuristicTier; ruleVersion: string }> = [];
      for (const [taskId, byTier] of store.entries()) {
        for (const [tier, def] of byTier.entries()) {
          items.push({ taskId, tier, ruleVersion: def.ruleVersion });
        }
      }
      return items.sort((a, b) => a.taskId.localeCompare(b.taskId) || a.tier.localeCompare(b.tier));
    },

    run<TInput, TOutput>(
      taskId: HybridTaskId,
      input: TInput,
      ctx: HeuristicExecutionContext,
      preferredTier: HeuristicTier = 'advanced',
    ): HybridResultEnvelope<TOutput> {
      if (ctx.signal?.aborted) {
        throw createAbortError();
      }

      const byTier = store.get(taskId);
      const handler = byTier ? resolveHandler(byTier, preferredTier) : undefined;
      if (!handler) {
        return buildAbstentionEnvelope<TOutput>(
          taskId,
          ctx,
          'unregistered-task',
          `No deterministic heuristic handler is registered for "${taskId}".`,
        );
      }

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

      const outcome = handler.execute(input, ctx);
      if (ctx.signal?.aborted) {
        throw createAbortError();
      }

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
    },
  };
}

/** Shared application-wide deterministic task registry singleton. */
export const heuristicRegistry: HeuristicRegistry = createHeuristicRegistry();
