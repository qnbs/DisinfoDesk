import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { DEFAULT_SETTINGS } from '@/config/system';
import { MEDIA_ITEMS } from '@/data/media';
import type { MediaAnalysisResponse, MediaItem } from '@/types';

const { analyze } = vi.hoisted(() => ({ analyze: vi.fn() }));
vi.mock('@/services/geminiService', () => ({ analyzeMediaWithGemini: analyze }));
import { useMediaAnalysis } from '@/components/useMediaAnalysis';

const answer = (plotSummary: string) => ({ plotSummary }) as MediaAnalysisResponse;
const pending: { resolve: (value: MediaAnalysisResponse) => void; reject: (error: Error) => void }[] = [];
const start = (item: MediaItem | null = MEDIA_ITEMS[0]) =>
  renderHook(({ item: media, settings }) => useMediaAnalysis(media, 'en', settings), { initialProps: { item, settings: DEFAULT_SETTINGS } });

beforeEach(() => {
  pending.length = 0;
  analyze.mockReset().mockImplementation(() => new Promise((resolve, reject) => pending.push({ resolve, reject })));
});

describe('useMediaAnalysis', () => {
  it('shows the result', async () => {
    const { result } = start();
    expect(result.current).toEqual({ analysis: null, loading: true });
    await act(async () => pending[0].resolve(answer('A')));
    expect(result.current).toEqual({ analysis: answer('A'), loading: false });
  });

  it('never shows the answer of an earlier request, whatever the order of the answers', async () => {
    const { result, rerender } = start();
    rerender({ item: MEDIA_ITEMS[0], settings: { ...DEFAULT_SETTINGS, thinkingBudget: 8192 } });
    await act(async () => pending[0].resolve(answer('old')));
    expect(result.current).toEqual({ analysis: null, loading: true });
    await act(async () => pending[1].resolve(answer('new')));
    expect(result.current).toEqual({ analysis: answer('new'), loading: false });
  });

  it('does not let a late earlier answer replace the newer one', async () => {
    const { result, rerender } = start();
    rerender({ item: MEDIA_ITEMS[1], settings: DEFAULT_SETTINGS });
    await act(async () => pending[1].resolve(answer('new')));
    await act(async () => pending[0].resolve(answer('old')));
    expect(result.current).toEqual({ analysis: answer('new'), loading: false });
  });

  it('does not show the previous item while the next one is loading', async () => {
    const { result, rerender } = start();
    await act(async () => pending[0].resolve(answer('first')));
    rerender({ item: MEDIA_ITEMS[1], settings: DEFAULT_SETTINGS });
    expect(result.current).toEqual({ analysis: null, loading: true });
  });

  it('ends loading after an error', async () => {
    const { result } = start();
    await act(async () => pending[0].reject(new Error('offline')));
    expect(result.current).toEqual({ analysis: null, loading: false });
  });

  it('asks nothing without an item', () => {
    const { result } = renderHook(() => useMediaAnalysis(null, 'en', DEFAULT_SETTINGS));
    expect(result.current).toEqual({ analysis: null, loading: false });
    expect(analyze).not.toHaveBeenCalled();
  });
});
