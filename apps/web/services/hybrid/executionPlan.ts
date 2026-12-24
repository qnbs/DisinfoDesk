import type { EndpointLocality, EngineCapability, ExtendedProviderId, HeuristicTier, HybridEngineKind, HybridExecutionMode, HybridResultEnvelope, HybridTaskId } from './types';

const CLOUD_PROVIDERS: ReadonlySet<ExtendedProviderId> = new Set([
  'gemini',
  'xai',
  'anthropic',
  'openai',
  'openrouter',
]);

export const DEFAULT_OLLAMA_ENDPOINT = 'http://localhost:11434';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/** Parse the same base used by both inference and model discovery. */
export function parseOllamaEndpoint(endpoint?: string): URL | null {
  const value = (endpoint ?? DEFAULT_OLLAMA_ENDPOINT).trim();
  if (!/^https?:\/\/[^/\\]/i.test(value) || /[\s\\?#]/.test(value)) return null;
  try {
    const parsed = new URL(value);
    if (value.split('/')[2].includes('@')) return null;
    if (parsed.port === '0') return null;
    parsed.pathname = parsed.pathname.replace(/\/+$/, '');
    return parsed;
  } catch {
    return null;
  }
}

export function classifyEndpointLocality(endpoint?: string): EndpointLocality {
  if (!endpoint) return 'invalid';
  const parsed = parseOllamaEndpoint(endpoint);
  if (!parsed) return 'invalid';
  return LOOPBACK_HOSTS.has(parsed.hostname) ? 'loopback' : 'lan-or-remote';
}

const PROVIDER_ENGINE_MAP: Readonly<Record<ExtendedProviderId, HybridEngineKind>> = {
  heuristic: 'deterministic-heuristic',
  chrome: 'browser-builtin',
  ollama: 'local-endpoint',
  gemini: 'cloud-api',
  xai: 'cloud-api',
  anthropic: 'cloud-api',
  openai: 'cloud-api',
  openrouter: 'cloud-api',
};

export function classifyEngineKind(provider: ExtendedProviderId): HybridEngineKind {
  return PROVIDER_ENGINE_MAP[provider] ?? 'unavailable';
}

export function isCloudProvider(provider: ExtendedProviderId): boolean {
  return CLOUD_PROVIDERS.has(provider);
}

export interface ExecutionPlan {
  primary: 'provider' | 'heuristic' | 'abstain';
  requestedEngine: HybridEngineKind;
  allowHeuristicFallback: boolean;
  preferredTier: HeuristicTier;
  policyReason?: HybridResultEnvelope<unknown>['fallbackReason'];
}

export interface ResolveExecutionPlanParams {
  taskId?: HybridTaskId;
  model?: string;
  mode: HybridExecutionMode;
  provider: ExtendedProviderId;
  hasHeuristic: boolean;
  /** Optional configured endpoint URL (e.g. Ollama) used to enforce loopback locality. */
  endpoint?: string;
  /** Optional pre-classified locality overriding URL inspection. */
  endpointLocality?: EndpointLocality;
}

export function isOffDeviceTarget(
  provider: ExtendedProviderId,
  endpoint?: string,
  endpointLocality?: EndpointLocality,
): boolean {
  if (isCloudProvider(provider)) return true;
  if (provider !== 'ollama') return false;
  const locality = endpointLocality ?? classifyEndpointLocality(endpoint);
  return locality !== 'loopback';
}

function planHeuristicsOnly(hasHeuristic: boolean): ExecutionPlan {
  return {
    primary: hasHeuristic ? 'heuristic' : 'abstain',
    requestedEngine: 'deterministic-heuristic',
    allowHeuristicFallback: false,
    preferredTier: 'advanced',
    policyReason: 'policy-heuristics-only',
  };
}

function planEco(
  requestedEngine: HybridEngineKind,
  hasHeuristic: boolean,
  offDevice: boolean,
): ExecutionPlan {
  const fallbackPrimary = offDevice ? 'abstain' : 'provider';
  return {
    primary: hasHeuristic ? 'heuristic' : fallbackPrimary,
    requestedEngine: hasHeuristic ? 'deterministic-heuristic' : requestedEngine,
    allowHeuristicFallback: hasHeuristic,
    preferredTier: 'basic',
    policyReason: 'policy-eco',
  };
}

function planBlockedOffDevice(requestedEngine: HybridEngineKind, hasHeuristic: boolean): ExecutionPlan {
  return {
    primary: hasHeuristic ? 'heuristic' : 'abstain',
    requestedEngine,
    allowHeuristicFallback: false,
    preferredTier: 'advanced',
    policyReason: 'policy-local-only',
  };
}

function isUnverifiedOllama({ provider, taskId, model }: ResolveExecutionPlanParams): boolean {
  if (provider !== 'ollama') return false;
  // Loopback proves the first hop only. Ollama can forward locally named models to the cloud.
  return Boolean(taskId) || /(?:[-:]cloud)(?:$|[-:])/i.test(model ?? '');
}

function allowsTask({ provider, endpoint, taskId }: ResolveExecutionPlanParams): boolean {
  if (provider === 'ollama' && !parseOllamaEndpoint(endpoint)) return false;
  return !taskId || providerCapability(provider, endpoint).supportedTasks.includes(taskId);
}

function planUnsupported(mode: HybridExecutionMode, requestedEngine: HybridEngineKind, hasHeuristic: boolean): ExecutionPlan {
  return {
    primary: hasHeuristic && mode !== 'selected-provider' ? 'heuristic' : 'abstain',
    requestedEngine,
    allowHeuristicFallback: false,
    preferredTier: 'advanced',
    policyReason: 'unsupported',
  };
}

export function resolveExecutionPlan(params: ResolveExecutionPlanParams): ExecutionPlan {
  const { mode, provider, hasHeuristic, endpoint, endpointLocality } = params;
  const requestedEngine = classifyEngineKind(provider);
  const offDevice = isUnverifiedOllama(params) || isOffDeviceTarget(provider, endpoint, endpointLocality);

  if (mode === 'heuristics-only') return planHeuristicsOnly(hasHeuristic);
  if (mode === 'local-only' && offDevice) return planBlockedOffDevice(requestedEngine, hasHeuristic);
  if (!allowsTask(params)) return planUnsupported(mode, requestedEngine, hasHeuristic);
  if (mode === 'eco') return planEco(requestedEngine, hasHeuristic, offDevice);
  return {
    primary: 'provider',
    requestedEngine,
    allowHeuristicFallback: hasHeuristic && FALLBACK_PROVIDER_MODES.has(mode),
    preferredTier: 'advanced',
  };
}

const FALLBACK_PROVIDER_MODES = new Set<HybridExecutionMode>(['opt-in-hybrid', 'local-only']);

const STREAMING_PROVIDERS: ReadonlySet<ExtendedProviderId> = new Set(['gemini', 'openrouter', 'chrome']);

const TEXT_TASKS: readonly HybridTaskId[] = ['analyzeTheory', 'debunkChat', 'enhanceTheory', 'generateSatire'];
const GEMINI_TASKS: readonly HybridTaskId[] = [...TEXT_TASKS, 'analyzeMedia', 'generateImage', 'liveAudioSession'];

function providerCapability(provider: ExtendedProviderId, endpoint?: string): EngineCapability {
  const engine = classifyEngineKind(provider);
  return {
    engine,
    providerId: provider,
    supportedTasks: PROVIDER_TASKS[provider] ?? [],
    supportsStreaming: STREAMING_PROVIDERS.has(provider),
    requiresNetwork: engine === 'cloud-api' || engine === 'local-endpoint',
    requiresApiKey: engine === 'cloud-api',
    onDevice: engine === 'browser-builtin',
    locality: provider === 'ollama' ? classifyEndpointLocality(endpoint ?? DEFAULT_OLLAMA_ENDPOINT) : undefined,
  };
}

const PROVIDER_TASKS: Partial<Record<ExtendedProviderId, readonly HybridTaskId[]>> = {
  gemini: GEMINI_TASKS,
  xai: TEXT_TASKS,
  anthropic: TEXT_TASKS,
  openrouter: [...TEXT_TASKS, 'analyzeMedia'],
  ollama: TEXT_TASKS,
  chrome: TEXT_TASKS,
};
