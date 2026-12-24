/**
 * What OpenRouter cost in this browser this month, and the limit that the user can set. The app checks it before a
 * request, so the last answer can go beyond it. Only a limit on the key itself, set at OpenRouter, holds everywhere.
 */
import { OPENROUTER_BUDGET_KEY } from '../../config/storageNames';

export interface Budget {
  /** The month in UTC, as OpenRouter counts it, for example "2026-12". */
  month: string;
  spentUsd: number;
  /** Answers without a reported or known price; they are not in the sum. */
  unknown: number;
  /** US dollars per month, or null for no limit. */
  limitUsd: number | null;
}

const thisMonth = () => new Date().toISOString().slice(0, 7);
const amount = (value: unknown): number => (typeof value === 'number' && value >= 0 ? value : 0);

/** Holds what could not be stored. */
let inMemory: Budget | null = null;

function stored(): Partial<Budget> {
  if (inMemory) return inMemory;
  try {
    return (JSON.parse(localStorage.getItem(OPENROUTER_BUDGET_KEY) ?? '{}') as Partial<Budget> | null) ?? {};
  } catch {
    return {};
  }
}

export function readBudget(): Budget {
  const { month, spentUsd, unknown, limitUsd } = stored();
  const limit = typeof limitUsd === 'number' ? amount(limitUsd) : null;
  const current = month === thisMonth();
  return { month: thisMonth(), spentUsd: current ? amount(spentUsd) : 0, unknown: current ? amount(unknown) : 0, limitUsd: limit };
}

function write(change: Partial<Budget>): void {
  const budget = { ...readBudget(), ...change };
  try {
    localStorage.setItem(OPENROUTER_BUDGET_KEY, JSON.stringify(budget));
    inMemory = null;
  } catch {
    inMemory = budget;
  }
}

/** Null means no limit. Anything else that is not an amount would silently remove the limit or block every request. */
export const isLimit = (value: number | null): boolean => value === null || (Number.isFinite(value) && value >= 0);

export function setLimit(limitUsd: number | null): void {
  if (!isLimit(limitUsd)) throw new RangeError('INVALID_LIMIT');
  write({ limitUsd });
}

/** Null: the cost of an answer is not known. */
export function addCost(usd: number | null): void {
  const { spentUsd, unknown } = readBudget();
  write(usd === null ? { unknown: unknown + 1 } : { spentUsd: spentUsd + usd });
}

/** Free models may be used even when the limit is reached. */
export function requireBudget(free: boolean): void {
  const { spentUsd, limitUsd } = readBudget();
  if (free) return;
  if (spentUsd >= (limitUsd ?? Infinity)) throw new Error('PROVIDER_BUDGET');
}
