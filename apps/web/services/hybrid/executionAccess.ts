import type { AIProvider, AppSettings } from '../../types';
import { DEFAULT_OLLAMA_ENDPOINT, classifyEndpointLocality, resolveExecutionPlan } from './executionPlan';
import type { HybridExecutionMode, HybridTaskId } from './types';

export interface ExecutionTarget {
  provider: AIProvider;
  model?: string;
  ollamaEndpoint?: string;
  hybridExecutionMode?: HybridExecutionMode;
  signal?: AbortSignal;
}

export class ExecutionUnavailableError extends Error {
  constructor(readonly task: HybridTaskId) {
    super('AI_POLICY_UNAVAILABLE');
    this.name = 'ExecutionUnavailableError';
  }
}

let activeMode: HybridExecutionMode | undefined;
let activeProvider: AIProvider | undefined;
let settingsKey: string | undefined;
let revision = new AbortController();

/** Called synchronously by the store, including during settings rehydration. */
export function updateExecutionSettings(settings: AppSettings): void {
  const { hybridExecutionMode, aiProvider, aiModelVersion, ollamaEndpoint, aiTemperature, thinkingBudget } = settings;
  const key = JSON.stringify([hybridExecutionMode, aiProvider, aiModelVersion, ollamaEndpoint, aiTemperature, thinkingBudget]);
  if (key === settingsKey) return;
  settingsKey = key;
  activeMode = hybridExecutionMode;
  activeProvider = aiProvider;
  const previous = revision;
  revision = new AbortController();
  previous.abort();
}

export function executionSignal(signal?: AbortSignal): AbortSignal {
  return signal && signal !== revision.signal ? combineSignals([signal, revision.signal]) : revision.signal;
}

/** AbortSignal.any is still missing in some webviews. Preserve the caller's reason there as well. */
export function combineSignals(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(signals);
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      break;
    }
    signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true, signal: controller.signal });
  }
  return controller.signal;
}

export function executionMode(requested?: HybridExecutionMode): HybridExecutionMode {
  if (activeMode === 'heuristics-only' || requested === 'heuristics-only') return 'heuristics-only';
  if (activeMode === 'eco' || requested === 'eco') return 'eco';
  if (activeMode === 'local-only' || requested === 'local-only') return 'local-only';
  return requested ?? activeMode ?? 'selected-provider';
}

export function planForTask(task: HybridTaskId, target: ExecutionTarget, hasHeuristic = false) {
  return resolveExecutionPlan({
    taskId: task,
    mode: target.hybridExecutionMode ?? 'selected-provider',
    provider: target.provider,
    endpoint: target.ollamaEndpoint,
    model: target.model,
    hasHeuristic,
  });
}

const TASKS_WITH_HEURISTICS = new Set<HybridTaskId>(['analyzeTheory', 'debunkChat']);

export const taskHasRules = (task: HybridTaskId): boolean => TASKS_WITH_HEURISTICS.has(task);

/** Check the current policy as well as the request's snapshot before opening a transport. */
export function requireProvider(task: HybridTaskId, target: ExecutionTarget): AbortSignal {
  const signal = executionSignal(target.signal);
  signal.throwIfAborted();
  if (activeProvider && activeProvider !== target.provider) throw new ExecutionUnavailableError(task);
  const hybridExecutionMode = executionMode(target.hybridExecutionMode);
  const plan = planForTask(task, { ...target, hybridExecutionMode }, taskHasRules(task));
  if (plan.primary !== 'provider') throw new ExecutionUnavailableError(task);
  return signal;
}

/** Explicit settings actions use model-list endpoints, with no inference. */
export function configurationNetworkAllowed(provider: AIProvider, endpoint?: string, requested?: HybridExecutionMode): boolean {
  const mode = executionMode(requested);
  if (mode === 'heuristics-only' || provider === 'chrome') return false;
  if (provider === 'ollama' && classifyEndpointLocality(endpoint ?? DEFAULT_OLLAMA_ENDPOINT) === 'invalid') return false;
  if (mode === 'local-only' || mode === 'eco') {
    return provider === 'ollama' && classifyEndpointLocality(endpoint) === 'loopback';
  }
  return true;
}
