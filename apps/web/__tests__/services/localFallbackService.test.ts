import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getLocalFallbackStatus,
  setLoadProgress,
  disposeFallbackModels,
} from '../../services/localFallbackService';

describe('localFallbackService', () => {
  beforeEach(() => {
    disposeFallbackModels();
  });

  describe('getLocalFallbackStatus', () => {
    it('reports availability based on Worker and WebAssembly', () => {
      const status = getLocalFallbackStatus();
      expect(typeof status.available).toBe('boolean');
      expect(Array.isArray(status.modelsLoaded)).toBe(true);
      expect(status.loading).toBe(false);
    });
  });

  describe('setLoadProgress', () => {
    it('accepts and clears progress callback', () => {
      const cb = vi.fn();
      setLoadProgress(cb);
      setLoadProgress(null);
      expect(cb).not.toHaveBeenCalled();
    });
  });

  describe('disposeFallbackModels', () => {
    it('clears loaded model state', () => {
      disposeFallbackModels();
      const status = getLocalFallbackStatus();
      expect(status.modelsLoaded).toEqual([]);
      expect(status.error).toBeUndefined();
    });
  });
});
