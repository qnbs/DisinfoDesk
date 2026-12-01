import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  estimateTokens,
  calculateCost,
  trackCost,
  getCostSummary,
  checkBudget,
  resetSessionCosts,
  checkRateLimit,
  getRemainingCalls,
} from '../../services/aiCostService';

const HOUR_MS = 3600000;

describe('aiCostService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Expire any leftover rate-limit windows from prior tests (module-level buckets)
    vi.advanceTimersByTime(HOUR_MS + 1);
    vi.setSystemTime(new Date('2026-06-02T12:00:00Z'));
    resetSessionCosts();
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('estimateTokens', () => {
    it('returns 0 for empty input', () => {
      expect(estimateTokens('')).toBe(0);
    });

    it('estimates from character length', () => {
      expect(estimateTokens('hello world')).toBeGreaterThan(0);
    });
  });

  describe('calculateCost', () => {
    it('returns 0 for local models', () => {
      expect(calculateCost('ollama', 'any-installed-model', 1000, 1000)).toBe(0);
    });

    it('calculates positive cost for paid models', () => {
      expect(calculateCost('anthropic', 'claude-sonnet-5-5', 1_000_000, 1_000_000)).toBe(12);
    });

    it('does not invent a price for an unknown model', () => {
      expect(calculateCost('anthropic', 'claude-future-9', 1_000_000, 1_000_000)).toBeNull();
      expect(trackCost({ provider: 'anthropic', model: 'claude-future-9', input: 'in', output: 'out' }).costUSD).toBeNull();
      expect(getCostSummary()).toMatchObject({ sessionCostUSD: 0, totalCalls: 1, callsWithoutPrice: 1 });
    });
  });

  describe('trackCost and getCostSummary', () => {
    it('records session and lifetime costs', () => {
      trackCost({ provider: 'xai', model: 'grok-4.3', input: 'input text', output: 'output text', endpoint: 'test' });
      const summary = getCostSummary();
      expect(summary.totalCalls).toBe(1);
      expect(summary.byProvider.xai?.calls).toBe(1);
      expect(summary.lifetimeCostUSD).toBeGreaterThanOrEqual(0);
    });
  });

  describe('checkBudget', () => {
    it('returns ok when under budget', () => {
      expect(checkBudget(10).ok).toBe(true);
    });

    it('warns at 80% of budget', () => {
      // A model whose price does not change with the date: 1000 + 1000 tokens cost $0.012.
      for (let i = 0; i < 10; i++) {
        trackCost({ provider: 'anthropic', model: 'claude-sonnet-5-5', input: 'x'.repeat(3500), output: 'y'.repeat(3500) });
      }
      const result = checkBudget(0.14);
      expect(result.ok).toBe(true);
      expect(result.warning).toMatch(/BUDGET_WARNING/);
    });
  });

  describe('resetSessionCosts', () => {
    it('clears session entries', () => {
      trackCost({ provider: 'gemini', model: 'gemini-3.8-flash', input: 'a', output: 'b' });
      resetSessionCosts();
      expect(getCostSummary().totalCalls).toBe(0);
    });
  });

  describe('checkRateLimit', () => {
    it('allows calls within limit', () => {
      expect(() => checkRateLimit('chrome')).not.toThrow();
      expect(getRemainingCalls('chrome')).toBeLessThan(120);
    });

    it('throws when hourly limit exceeded', () => {
      for (let i = 0; i < 40; i++) {
        checkRateLimit('xai');
      }
      expect(() => checkRateLimit('xai')).toThrow(/RATE_LIMIT_EXCEEDED/);
    });

    it('resets bucket after window expires', () => {
      for (let i = 0; i < 40; i++) {
        checkRateLimit('anthropic');
      }
      vi.advanceTimersByTime(HOUR_MS + 1);
      expect(() => checkRateLimit('anthropic')).not.toThrow();
    });
  });
});
