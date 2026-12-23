import type { AIProvider } from '../types';
import { executionMode, planForTask, taskHasRules, type ExecutionTarget } from './hybrid/executionAccess';
import type { HybridTaskId } from './hybrid/types';
import { secureApiKeyService } from './secureApiKeyService';

/**
 * The cloud provider that a request would fail with because no key is stored, or null. Asked before a request, so that
 * the user can choose. The opt-in hybrid mode is left out: there the user has already agreed to rules as a substitute.
 */
export async function missingKey(task: HybridTaskId, target: ExecutionTarget): Promise<AIProvider | null> {
  const hybridExecutionMode = executionMode(target.hybridExecutionMode);
  const plan = planForTask(task, { ...target, hybridExecutionMode }, taskHasRules(task));
  const goesToCloud = plan.primary === 'provider' && plan.requestedEngine === 'cloud-api';
  if (!goesToCloud || plan.allowHeuristicFallback) return null;
  // Without access to the storage nothing is known; the request itself then reports the cause.
  const stored = await secureApiKeyService.hasProviderKey(target.provider).catch(() => true);
  return stored ? null : target.provider;
}

/** The same cause, reported by a request. */
export const isMissingKeyError = (message = ''): boolean => /MISSING_[A-Z]+_API_KEY/.test(message);
