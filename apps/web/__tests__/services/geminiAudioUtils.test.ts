import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn(),
  HarmCategory: {},
  HarmBlockThreshold: {},
  Schema: {},
  Type: {},
  Modality: {},
  ThinkingLevel: {},
}));

vi.mock('../../services/dbService', () => ({
  dbService: {
    getAnalysis: vi.fn(),
    saveAnalysis: vi.fn(),
  },
}));

vi.mock('../../services/secureApiKeyService', () => ({
  secureApiKeyService: {
    getApiKey: vi.fn().mockResolvedValue('AIza-test-key'),
  },
}));

vi.mock('../../services/aiCostService', () => ({
  checkRateLimit: vi.fn(),
  trackCost: vi.fn(),
}));

vi.mock('../../services/localFallbackService', () => ({
  analyzeTheoryLocally: vi.fn(),
  generateSatireLocally: vi.fn(),
  chatLocally: vi.fn(),
}));

import { blobToB64, base64ToUint8Array, resetChatSession } from '../../services/geminiService';

describe('geminiService audio utilities', () => {
  beforeEach(() => {
    resetChatSession();
  });

  describe('base64ToUint8Array', () => {
    it('round-trips with btoa/atob', () => {
      const original = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"
      const b64 = btoa(String.fromCharCode(...original));
      const decoded = base64ToUint8Array(b64);
      expect(Array.from(decoded)).toEqual(Array.from(original));
    });
  });

  describe('blobToB64', () => {
    it('encodes blob content without data URL prefix', async () => {
      const blob = new Blob(['hello'], { type: 'text/plain' });
      const b64 = await blobToB64(blob);
      expect(b64).toBeTruthy();
      expect(b64).not.toContain('data:');
      expect(atob(b64)).toBe('hello');
    });
  });

  describe('resetChatSession', () => {
    it('can be called without throwing', () => {
      expect(() => resetChatSession()).not.toThrow();
    });
  });
});
