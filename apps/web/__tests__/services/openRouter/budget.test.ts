import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPENROUTER_BUDGET_KEY } from '@/config/storageNames';
import { addCost, readBudget, requireBudget, setLimit } from '@/services/openRouter/budget';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: Date.parse('2026-12-31T23:59:00Z') });
});
afterEach(() => vi.useRealTimers());

describe('the monthly limit for OpenRouter', () => {
  it.each([-5, Infinity, NaN])('refuses %d as a limit and keeps the old one', (value) => {
    setLimit(3);
    expect(() => setLimit(value)).toThrow('INVALID_LIMIT');
    expect(readBudget().limitUsd).toBe(3);
  });

  it('starts again in a new month and keeps the limit', () => {
    setLimit(1);
    addCost(1);
    addCost(null);
    expect(readBudget()).toEqual({ month: '2026-12', spentUsd: 1, unknown: 1, limitUsd: 1 });
    expect(() => requireBudget(false)).toThrow('PROVIDER_BUDGET');
    vi.setSystemTime(Date.parse('2027-01-01T00:00:00Z'));
    expect(readBudget()).toEqual({ month: '2027-01', spentUsd: 0, unknown: 0, limitUsd: 1 });
    expect(() => requireBudget(false)).not.toThrow();
  });

  it('does not limit anything unless the user wants it', () => {
    addCost(1000);
    expect(() => requireBudget(false)).not.toThrow();
  });

  it('treats zero as a limit: nothing that costs money', () => {
    setLimit(0);
    expect(() => requireBudget(false)).toThrow('PROVIDER_BUDGET');
    expect(() => requireBudget(true)).not.toThrow();
  });

  it('counts in this tab if nothing can be stored', () => {
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    addCost(2);
    expect(readBudget().spentUsd).toBe(2);
    full.mockRestore();
    addCost(1);
    expect(JSON.parse(localStorage.getItem(OPENROUTER_BUDGET_KEY) ?? '{}')).toMatchObject({ spentUsd: 3 });
  });

  it.each(['{', 'null', '{"month":"2026-12","spentUsd":-5,"limitUsd":"x"}'])('ignores unusable stored content (%s)', (content) => {
    localStorage.setItem(OPENROUTER_BUDGET_KEY, content);
    expect(readBudget()).toEqual({ month: '2026-12', spentUsd: 0, unknown: 0, limitUsd: null });
  });
});
