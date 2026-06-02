import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  inspectChromeBuiltInCapabilities,
  resetChromeSession,
} from '../../services/chromeBuiltInService';

describe('chromeBuiltInService', () => {
  beforeEach(() => {
    resetChromeSession();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetChromeSession();
  });

  it('reports unsupported when LanguageModel is missing', async () => {
    vi.stubGlobal('LanguageModel', undefined);
    const caps = await inspectChromeBuiltInCapabilities('en');
    expect(caps.supported).toBe(false);
    expect(caps.availability).toBe('no-api');
  });

  it('reports availability when LanguageModel is present', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn(),
    });
    const caps = await inspectChromeBuiltInCapabilities('de', 'chrome-gemini-nano');
    expect(caps.supported).toBe(true);
    expect(caps.availability).toBe('available');
  });
});
