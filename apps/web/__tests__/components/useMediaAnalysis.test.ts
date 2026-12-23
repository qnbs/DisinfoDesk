import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { DEFAULT_SETTINGS } from '@/config/system';
import { MEDIA_ITEMS } from '@/data/media';
import type { AppSettings, MediaAnalysisResponse, MediaItem, StoredMediaAnalysis } from '@/types';

const { analyze, getMediaAnalysis } = vi.hoisted(() => ({ analyze: vi.fn(), getMediaAnalysis: vi.fn() }));
vi.mock('@/services/aiOrchestrationService', () => ({ analyzeMediaRouted: analyze }));
vi.mock('@/services/dbService', () => ({ dbService: { getMediaAnalysis } }));
import { useMediaAnalysis } from '@/components/useMediaAnalysis';

const answer = (plotSummary: string) => ({ plotSummary }) as MediaAnalysisResponse;
const pending: { resolve: (value: MediaAnalysisResponse) => void; reject: (error: Error) => void }[] = [];
const start = (item: MediaItem | null = MEDIA_ITEMS[0], settings: AppSettings = DEFAULT_SETTINGS) =>
  renderHook(({ item: media, settings }) => useMediaAnalysis(media, 'en', settings), { initialProps: { item, settings } });

const saved = (item: MediaItem, plotSummary: string): StoredMediaAnalysis => ({
  id: item.id, title: item.title, data: answer(plotSummary), timestamp: 1, mediaType: item.type, language: 'en',
});

beforeEach(() => {
  pending.length = 0;
  getMediaAnalysis.mockReset().mockResolvedValue(undefined);
  analyze.mockReset().mockImplementation(() => new Promise((resolve, reject) => pending.push({ resolve, reject })));
});

describe('useMediaAnalysis', () => {
  it.each([
    { hybridExecutionMode: 'heuristics-only' },
    { hybridExecutionMode: 'local-only' },
    { aiProvider: 'anthropic' },
  ] as const)('reopens matching saved media when new inference is unavailable (%j)', async (settings) => {
    const item = MEDIA_ITEMS[0];
    getMediaAnalysis.mockResolvedValue(saved(item, 'Saved Gemini assessment'));
    const { result } = start(item, { ...DEFAULT_SETTINGS, ...settings });
    await waitFor(() => expect(result.current).toMatchObject({
      analysis: answer('Saved Gemini assessment'), isHistorical: true, available: false, loading: false,
    }));
    act(() => result.current.create());
    expect(analyze).not.toHaveBeenCalled();
    expect(getMediaAnalysis).toHaveBeenCalledWith(item.id);
  });

  it('ignores a saved record from an earlier item when reads finish out of order', async () => {
    const [first, second] = MEDIA_ITEMS;
    let finish!: (value: StoredMediaAnalysis) => void;
    getMediaAnalysis.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce(saved(second, 'Second saved'));
    const { result, rerender } = start(first);
    rerender({ item: second, settings: DEFAULT_SETTINGS });
    await waitFor(() => expect(result.current.analysis).toEqual(answer('Second saved')));
    await act(async () => finish(saved(first, 'First saved')));
    expect(result.current.analysis).toEqual(answer('Second saved'));
    expect(analyze).not.toHaveBeenCalled();
  });

  it('keeps new analysis visible when an older history read finishes late', async () => {
    const item = MEDIA_ITEMS[0];
    let finish!: (value: StoredMediaAnalysis) => void;
    getMediaAnalysis.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const { result } = start(item);
    act(() => result.current.create());
    await act(async () => pending[0].resolve(answer('New result')));
    await act(async () => finish(saved(item, 'Old result')));
    expect(result.current).toMatchObject({ analysis: answer('New result'), isHistorical: false });
  });

  it('keeps the cause of a failure until the next attempt', async () => {
    const { result } = start();
    act(() => result.current.create());
    await act(async () => pending[0].reject(new Error('PROVIDER_QUOTA: 429')));
    expect(result.current).toMatchObject({ analysis: null, loading: false, error: 'PROVIDER_QUOTA: 429' });
    act(() => result.current.create());
    expect(result.current.error).toBeUndefined();
  });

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
