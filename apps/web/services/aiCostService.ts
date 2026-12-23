/**
 * AI Rate Limiter & Cost Tracker
 * 
 * Features:
 * - Per-provider sliding-window rate limiting
 * - Token cost estimation per model
 * - Session & lifetime cost tracking (persisted to IndexedDB)
 * - Budget alerts when thresholds are exceeded
 */
import { AIProvider } from '../types';
import { priceOf, type ModelPrice } from '../config/aiModels';
import { LIFETIME_COST_KEY as LIFETIME_KEY, SESSION_COST_KEY as SESSION_KEY } from '../config/storageNames';

// --- Rate Limiter ---

interface RateBucket {
  calls: number;
  windowStart: number;
}

/** Per-provider rate limits (calls per window) */
const RATE_LIMITS: Record<AIProvider, { maxCalls: number; windowMs: number }> = {
  gemini: { maxCalls: 60, windowMs: 3600000 },    // 60/hour
  xai: { maxCalls: 40, windowMs: 3600000 },        // 40/hour
  anthropic: { maxCalls: 40, windowMs: 3600000 },  // 40/hour
  openrouter: { maxCalls: 60, windowMs: 3600000 }, // 60/hour
  ollama: { maxCalls: 200, windowMs: 3600000 },    // 200/hour (local, generous)
  chrome: { maxCalls: 120, windowMs: 3600000 },   // 120/hour (on-device, generous)
};

const buckets: Record<string, RateBucket> = {};

/**
 * Check rate limit for a provider. Throws if exceeded.
 */
export function checkRateLimit(provider: AIProvider): void {
  const limit = RATE_LIMITS[provider];
  if (!limit) return;

  const key = provider;
  if (!buckets[key]) {
    buckets[key] = { calls: 0, windowStart: Date.now() };
  }

  const bucket = buckets[key];
  const now = Date.now();

  // Reset window if expired
  if (now - bucket.windowStart > limit.windowMs) {
    bucket.calls = 0;
    bucket.windowStart = now;
  }

  if (bucket.calls >= limit.maxCalls) {
    const resetIn = Math.ceil((limit.windowMs - (now - bucket.windowStart)) / 60000);
    throw new Error(
      `RATE_LIMIT_EXCEEDED: ${provider} limit (${limit.maxCalls}/hr) reached. Resets in ~${resetIn}min.`
    );
  }

  bucket.calls++;
}

/**
 * Get remaining calls for a provider in the current window
 */
export function getRemainingCalls(provider: AIProvider): number {
  const limit = RATE_LIMITS[provider];
  if (!limit) return Infinity;
  const bucket = buckets[provider];
  if (!bucket) return limit.maxCalls;
  const now = Date.now();
  if (now - bucket.windowStart > limit.windowMs) return limit.maxCalls;
  return Math.max(0, limit.maxCalls - bucket.calls);
}

// --- Cost Tracker ---

export interface CostEntry {
  timestamp: number;
  provider: AIProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** null: the price of the model is not known. */
  costUSD: number | null;
  /** The provider reported the cost; otherwise it is an estimate from the length of the texts. */
  reported?: boolean;
  endpoint: string;
}

export interface CostSummary {
  sessionCostUSD: number;
  lifetimeCostUSD: number;
  totalCalls: number;
  /** Calls whose cost is not known and not part of the sums. */
  callsWithoutPrice: number;
  byProvider: Record<string, { calls: number; costUSD: number }>;
  recentEntries: CostEntry[];
}


/** Rough token estimation: ~4 chars per token for English, ~3 for other */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 3.5);
}

const FREE_PROVIDERS: readonly string[] = ['ollama', 'chrome'];

/** The cost at a price per million tokens; null stays unknown. */
export const costAt = (price: ModelPrice | null, inputTokens: number, outputTokens: number): number | null =>
  price && (inputTokens * price.input + outputTokens * price.output) / 1_000_000;

/**
 * Estimated cost of a call in USD, or null if the price of the model is not known.
 */
export function calculateCost(
  provider: AIProvider,
  model: string,
  inputTokens: number,
  outputTokens: number
): number | null {
  if (FREE_PROVIDERS.includes(provider)) return 0;
  return costAt(priceOf(model), inputTokens, outputTokens);
}

interface TrackedCall {
  provider: AIProvider;
  model: string;
  input: string;
  output: string;
  endpoint?: string;
  /** What the provider says about the call. Each value replaces the estimate. */
  actual?: { costUsd?: number; inputTokens?: number; outputTokens?: number };
  /** For models that are not in the app's own list. */
  price?: ModelPrice | null;
}

/**
 * Record a completed API call's cost
 */
export function trackCost({ provider, model, input, output, endpoint = '', actual = {}, price }: TrackedCall): CostEntry {
  const { inputTokens = estimateTokens(input), outputTokens = estimateTokens(output), costUsd } = actual;
  const estimate = price === undefined
    ? calculateCost(provider, model, inputTokens, outputTokens)
    : costAt(price, inputTokens, outputTokens);
  const costUSD = costUsd ?? estimate;

  const entry: CostEntry = {
    timestamp: Date.now(),
    provider,
    model,
    inputTokens,
    outputTokens,
    costUSD,
    reported: costUsd !== undefined,
    endpoint,
  };

  // Update session totals
  try {
    const session = getSessionCosts();
    session.push(entry);
    // Keep last 500 entries per session
    if (session.length > 500) session.splice(0, session.length - 500);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch { /* sessionStorage may be unavailable */ }

  // Update lifetime total
  try {
    const lifetime = getLifetimeCost();
    localStorage.setItem(LIFETIME_KEY, JSON.stringify({
      totalCostUSD: lifetime + (costUSD ?? 0),
      lastUpdated: Date.now(),
    }));
  } catch { /* localStorage may be unavailable */ }

  return entry;
}

function getSessionCosts(): CostEntry[] {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function getLifetimeCost(): number {
  try {
    const raw = localStorage.getItem(LIFETIME_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    return data.totalCostUSD ?? 0;
  } catch { return 0; }
}

/**
 * Get full cost summary
 */
export function getCostSummary(): CostSummary {
  const session = getSessionCosts();
  const sessionCost = session.reduce((sum, e) => sum + (e.costUSD ?? 0), 0);
  const lifetimeCost = getLifetimeCost();

  const byProvider: Record<string, { calls: number; costUSD: number }> = {};
  for (const entry of session) {
    const key = entry.provider;
    if (!byProvider[key]) byProvider[key] = { calls: 0, costUSD: 0 };
    byProvider[key].calls++;
    byProvider[key].costUSD += entry.costUSD ?? 0;
  }

  return {
    sessionCostUSD: sessionCost,
    lifetimeCostUSD: lifetimeCost,
    totalCalls: session.length,
    callsWithoutPrice: session.filter((entry) => entry.costUSD === null).length,
    byProvider,
    recentEntries: session.slice(-20),
  };
}

/**
 * Check if session cost exceeds budget. Returns warning if near limit.
 */
export function checkBudget(budgetUSD: number): { ok: boolean; warning?: string; spent: number } {
  const session = getSessionCosts();
  const spent = session.reduce((sum, e) => sum + (e.costUSD ?? 0), 0);
  
  if (spent >= budgetUSD) {
    return { ok: false, warning: `BUDGET_EXCEEDED: Session cost $${spent.toFixed(4)} exceeds budget $${budgetUSD.toFixed(2)}`, spent };
  }
  if (spent >= budgetUSD * 0.8) {
    return { ok: true, warning: `BUDGET_WARNING: Session cost $${spent.toFixed(4)} is at ${((spent / budgetUSD) * 100).toFixed(0)}% of budget`, spent };
  }
  return { ok: true, spent };
}

/**
 * Reset session cost tracking
 */
export function resetSessionCosts(): void {
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}
