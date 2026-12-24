import { describe, expect, it } from 'vitest';
import de from '@/locales/de/settings.json';
import en from '@/locales/en/settings.json';

describe.each([['de', de], ['en', en]])('provider guides (%s)', (_language, { guides }) => {
  // Quotas and credits change without notice; the provider's page is the only current source.
  it.each(['gemini', 'xai', 'anthropic', 'openrouter'] as const)('links the prices of %s and states no amount', (provider) => {
    expect(guides[provider].free).toMatch(/<a>.+<\/a>/);
    expect(guides[provider].free).not.toMatch(/\d/);
  });
});
