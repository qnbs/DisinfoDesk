import { useEffect, useRef, useState } from 'react';
import type { HybridTaskId } from '../services/hybrid/types';
import { missingKey } from '../services/missingKey';
import { useAppSelector } from '../store/hooks';
import type { AIProvider } from '../types';

interface StoredAnswer {
  /** Changes with the request, so that the storage is asked again. */
  id: string;
  /** Whether the request can be answered from the storage. Then it needs no key. */
  exists: () => Promise<boolean>;
}

/** The answer to a question that is asked again when `id` changes. Undefined until then. */
function useAnswer<T>(id: string, ask: () => Promise<T>): T | undefined {
  const [answer, setAnswer] = useState<{ id: string; value: T }>();
  const latest = useRef(ask);

  useEffect(() => { latest.current = ask; });

  useEffect(() => {
    let current = true;
    void latest.current().then((value) => { if (current) setAnswer({ id, value }); });
    return () => void (current = false);
  }, [id]);

  return answer?.id === id ? answer.value : undefined;
}

/**
 * The provider that needs a key before the task can run with the current settings, or null.
 * Undefined until that is known; nothing may be sent before.
 */
export function useMissingKey(task: HybridTaskId, stored?: StoredAnswer): AIProvider | null | undefined {
  const { aiProvider: provider, aiModelVersion: model, ollamaEndpoint, hybridExecutionMode } = useAppSelector((state) => state.settings.config);
  const target = { provider, model, ollamaEndpoint, hybridExecutionMode };
  const id = JSON.stringify([task, target]);
  const missing = useAnswer(id, () => missingKey(task, target));
  const isStored = useAnswer(
    JSON.stringify([id, missing, stored?.id]),
    async () => Boolean(missing && await stored?.exists().catch(() => false)),
  );

  if (!missing) return missing;
  if (isStored === undefined) return undefined;
  return isStored ? null : missing;
}
