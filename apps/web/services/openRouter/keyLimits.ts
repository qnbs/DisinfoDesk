/** What OpenRouter says about a key. A value that is missing was not reported. */
export interface KeyLimits {
  /** US dollars; null: the key has no limit. */
  remainingUsd?: number | null;
  usedThisMonthUsd?: number;
  /** Requests to free models that are left today. */
  freeRequestsLeft?: number;
}

const numberOf = (value: unknown): number | undefined => (typeof value === 'number' ? value : undefined);

export function keyLimitsOf(answer: unknown): KeyLimits {
  const { limit_remaining: remaining, usage_monthly: used, free_model_daily_requests: free } =
    ((answer as { data?: Record<string, unknown> } | null)?.data ?? {});
  return {
    remainingUsd: remaining === null ? null : numberOf(remaining),
    usedThisMonthUsd: numberOf(used),
    freeRequestsLeft: numberOf((free as { remaining?: unknown } | null | undefined)?.remaining),
  };
}
