import { useEffect, useState } from 'react';
import type { HybridTaskId } from '../services/hybrid/types';
import { missingKey } from '../services/missingKey';
import { useAppSelector } from '../store/hooks';
import type { AIProvider } from '../types';

/** The provider that needs a key before the task can run with the current settings, or null. */
export function useMissingKey(task: HybridTaskId): AIProvider | null {
  const { aiProvider: provider, aiModelVersion: model, ollamaEndpoint, hybridExecutionMode } = useAppSelector((state) => state.settings.config);
  const [missing, setMissing] = useState<AIProvider | null>(null);

  useEffect(() => {
    let current = true;
    void missingKey(task, { provider, model, ollamaEndpoint, hybridExecutionMode }).then((result) => {
      if (current) setMissing(result);
    });
    return () => void (current = false);
  }, [task, provider, model, ollamaEndpoint, hybridExecutionMode]);

  return missing === provider ? missing : null;
}
