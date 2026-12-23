import { useEffect, useState } from 'react';
import { listAvailableModels } from '../../services/aiProviderService';
import { configurationNetworkAllowed, executionSignal } from '../../services/hybrid/executionAccess';
import type { HybridExecutionMode } from '../../services/hybrid/types';
import type { AvailableModel } from '../../services/modelLists';
import type { AIProvider } from '../../types';

interface Discovery {
  key: string;
  status: 'idle' | 'pending' | 'loaded' | 'failed';
  models: AvailableModel[] | null;
}

const IDLE: Discovery = { key: '', status: 'idle', models: null };

/** Back to idle if a changed setting ended the request; that says nothing about the provider. */
async function request(key: string, provider: AIProvider, ollamaEndpoint?: string): Promise<Discovery> {
  const signal = executionSignal();
  const models = await listAvailableModels(provider, ollamaEndpoint).catch(() => null);
  if (signal.aborted) return IDLE;
  return { key, status: models ? 'loaded' : 'failed', models };
}

/** The models that the provider offers right now. */
export function useModelDiscovery(provider: AIProvider, ollamaEndpoint?: string, hybridExecutionMode?: HybridExecutionMode) {
  const [discovery, setDiscovery] = useState(IDLE);
  const key = JSON.stringify([provider, ollamaEndpoint, hybridExecutionMode]);
  const { status, models: available } = discovery.key === key ? discovery : IDLE;
  const canDiscover = configurationNetworkAllowed(provider, ollamaEndpoint, hybridExecutionMode);

  const discover = async () => {
    const pending: Discovery = { key, status: 'pending', models: null };
    setDiscovery(pending);
    const result = await request(key, provider, ollamaEndpoint);
    setDiscovery((current) => current === pending ? result : current);
  };

  // Listing is free and needs the stored key; without one nothing is sent. A local server is asked only on
  // request: the endpoint may be half typed, and the browser may ask for access to the local network.
  const automatic = canDiscover && provider !== 'ollama';
  useEffect(() => {
    if (!automatic) return undefined;
    let mounted = true;
    void request(key, provider, ollamaEndpoint).then((result) => {
      // Nobody asked, so only a list is worth showing. A request by the user takes precedence.
      if (mounted && result.models) setDiscovery((current) => current.key === key ? current : result);
    });
    return () => void (mounted = false);
  }, [automatic, key, provider, ollamaEndpoint]);

  return { canDiscover, status, available, discover };
}
