import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { DEFAULT_SETTINGS } from '@/config/system';
import { MEDIA_ITEMS } from '@/data/media';
import type { MediaAnalysisResponse, MediaItem } from '@/types';

const { analyze } = vi.hoisted(() => ({ analyze: vi.fn() }));
vi.mock('@/services/aiOrchestrationService', () => ({ analyzeMediaRouted: analyze }));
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
    expect(analyze).not.toHaveBeenCalled();
    act(() => result.current.create());
    expect(result.current).toMatchObject({ analysis: null, loading: true });
    await act(async () => pending[0].resolve(answer('A')));
    expect(result.current).toMatchObject({ analysis: answer('A'), loading: false });
  });

  it('never shows the answer of an earlier request, whatever the order of the answers', async () => {
    const { result, rerender } = start();
    act(() => result.current.create());
    rerender({ item: MEDIA_ITEMS[0], settings: { ...DEFAULT_SETTINGS, thinkingBudget: 8192 } });
    expect(analyze).toHaveBeenCalledOnce();
    act(() => result.current.create());
    await act(async () => pending[0].resolve(answer('old')));
    expect(result.current).toMatchObject({ analysis: null, loading: true });
    await act(async () => pending[1].resolve(answer('new')));
    expect(result.current).toMatchObject({ analysis: answer('new'), loading: false });
  });

  it('does not let a late earlier answer replace the newer one', async () => {
    const { result, rerender } = start();
    act(() => result.current.create());
    rerender({ item: MEDIA_ITEMS[1], settings: DEFAULT_SETTINGS });
    expect(analyze).toHaveBeenCalledOnce();
    act(() => result.current.create());
    await act(async () => pending[1].resolve(answer('new')));
    await act(async () => pending[0].resolve(answer('old')));
    expect(result.current).toMatchObject({ analysis: answer('new'), loading: false });
  });

  it('does not show the previous item while the next one is loading', async () => {
    const { result, rerender } = start();
    act(() => result.current.create());
    await act(async () => pending[0].resolve(answer('first')));
    rerender({ item: MEDIA_ITEMS[1], settings: DEFAULT_SETTINGS });
    expect(analyze).toHaveBeenCalledOnce();
    act(() => result.current.create());
    expect(result.current).toMatchObject({ analysis: null, loading: true });
  });

  it('ends loading after an error', async () => {
    const { result } = start();
    act(() => result.current.create());
    await act(async () => pending[0].reject(new Error('offline')));
    expect(result.current).toMatchObject({ analysis: null, loading: false });
  });

  it('discards a late result when changing to a mode that blocks media inference', async () => {
    const { result, rerender } = start();
    act(() => result.current.create());
    rerender({ item: MEDIA_ITEMS[0], settings: { ...DEFAULT_SETTINGS, hybridExecutionMode: 'local-only' } });
    await act(async () => pending[0].resolve(answer('obsolete')));
    expect(result.current).toMatchObject({ analysis: null, loading: false, available: false });
    act(() => result.current.create());
    expect(analyze).toHaveBeenCalledOnce();
    rerender({ item: MEDIA_ITEMS[0], settings: DEFAULT_SETTINGS });
    expect(analyze).toHaveBeenCalledOnce();
  });

  it('asks nothing without an item', () => {
    const { result } = renderHook(() => useMediaAnalysis(null, 'en', DEFAULT_SETTINGS));
    expect(result.current).toMatchObject({ analysis: null, loading: false, available: false });
    act(() => result.current.create());
    expect(analyze).not.toHaveBeenCalled();
  });

  it('does not request another analysis after returning to an earlier language', async () => {
    const { result, rerender } = renderHook(
      ({ language }: { language: 'en' | 'de' }) => useMediaAnalysis(MEDIA_ITEMS[0], language, DEFAULT_SETTINGS),
      { initialProps: { language: 'en' } },
    );
    act(() => result.current.create());
    await act(async () => pending[0].resolve(answer('English result')));
    rerender({ language: 'de' });
    rerender({ language: 'en' });
    expect(analyze).toHaveBeenCalledOnce();
    expect(result.current.analysis).toEqual(answer('English result'));
  });
});
