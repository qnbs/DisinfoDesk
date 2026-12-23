import { useCallback, useEffect, useState } from 'react';
import { listAvailableModels } from '../../services/aiProviderService';
import { configurationNetworkAllowed, executionSignal } from '../../services/hybrid/executionAccess';
import type { HybridExecutionMode } from '../../services/hybrid/types';
import type { AvailableModel } from '../../services/modelLists';
import type { AIProvider } from '../../types';

interface Discovery {
  key: string;
  pending: boolean;
  models: AvailableModel[] | null;
}

/** The models that the provider offers right now. */
export function useModelDiscovery(provider: AIProvider, ollamaEndpoint?: string, hybridExecutionMode?: HybridExecutionMode) {
  const [discovery, setDiscovery] = useState<Discovery>();
  const key = JSON.stringify([provider, ollamaEndpoint, hybridExecutionMode]);
  const currentDiscovery = discovery?.key === key ? discovery : undefined;
  const available = currentDiscovery?.models ?? null;
  const canDiscover = configurationNetworkAllowed(provider, ollamaEndpoint, hybridExecutionMode);
  /** undefined if a changed setting ended the request; that says nothing about the provider. */
  const load = useCallback(async () => {
    const signal = executionSignal();
    const models = await listAvailableModels(provider, ollamaEndpoint).catch(() => null);
    return signal.aborted ? undefined : models;
  }, [provider, ollamaEndpoint]);

  const discover = async () => {
    const request: Discovery = { key, pending: true, models: null };
    setDiscovery(request);
    const models = await load();
    const result = models === undefined ? undefined : { ...request, pending: false, models };
    setDiscovery((current) => current === request ? result : current);
  };

  // Listing is free and needs the stored key; without one nothing is sent. A local server is asked only on
  // request: the endpoint may be half typed, and the browser may ask for access to the local network.
  const automatic = canDiscover && provider !== 'ollama';
  useEffect(() => {
    if (!automatic) return undefined;
    let current = true;
    // Nobody asked, so only a list is worth showing. A request by the user takes precedence.
    void load().then((models) => {
      if (current && models) setDiscovery((known) => known?.key === key ? known : { key, pending: false, models });
    });
    return () => void (current = false);
  }, [automatic, load, key]);

  const pending = currentDiscovery?.pending ?? false;
  return { canDiscover, pending, available, unavailable: currentDiscovery !== undefined && !pending && !available, discover };
}
