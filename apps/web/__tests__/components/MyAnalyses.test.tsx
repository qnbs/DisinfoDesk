import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import { LanguageProvider } from '@/contexts/LanguageContext';
import i18n from '@/i18n/init';
import { MyAnalyses } from '@/components/MyAnalyses';
import * as reportUtils from '@/utils/factCheckReport';
import type { StoredAnalysis, StoredMediaAnalysis } from '@/types';

const mockGetAll = vi.fn();
const mockDelete = vi.fn();

vi.mock('@/services/dbService', () => ({
  dbService: {
    getAll: (...args: unknown[]) => mockGetAll(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
  },
}));

const sampleTheory: StoredAnalysis = {
  id: 'fc_moon_1',
  title: 'Moon Landing Hoax',
  timestamp: Date.now() - 3600_000,
  language: 'en',
  notes: 'Cross-checked NASA LRO imagery.',
  data: {
    id: 'moon',
    title: 'Moon Landing Hoax',
    shortDescription: 'Claims that the Apollo Moon landings were staged.',
    category: 'Space & Aviation',
    dangerLevel: 'Low',
    popularity: 85,
    originYear: '1970s',
    tags: ['apollo', 'space'],
    imageUrl: '',
    fullDescription: 'Apollo retroreflector evidence disproves studio staging claims.',
    originStory: '1970s pamphlet.',
    claims: ['No stars visible'],
    debunking: 'Camera exposure physics.',
    scientificConsensus: 'Confirmed by independent lunar orbiters.',
    origin: { provider: 'xai', model: 'grok-3', promptVersion: 2, retrieved: false },
    sources: [],
  },
};

const sampleMedia: StoredMediaAnalysis = {
  id: 'ma_film_1',
  title: 'Capricorn One',
  timestamp: Date.now() - 7200_000,
  language: 'en',
  mediaType: 'MOVIE',
  data: {
    plotSummary: 'Satirical thriller about a staged Mars mission.',
    hiddenSymbolism: 'Media skepticism.',
    predictiveProgramming: 'Space-age paranoia.',
    realWorldParallels: 'Moon landing narratives.',
  },
};

const renderAnalyses = () => {
  const store = configureStore({ reducer: { settings: settingsReducer } });
  store.dispatch(setLanguage('en'));
  return render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/analyses']}>
          <MyAnalyses />
        </MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
};

describe('MyAnalyses (#380)', () => {
  beforeEach(async () => {
    mockGetAll.mockReset().mockImplementation((storeName: string) =>
      Promise.resolve(storeName === 'analyses' ? [sampleTheory] : [sampleMedia]),
    );
    mockDelete.mockReset().mockResolvedValue(undefined);
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('requires inline confirmation before deleting an analysis and supports cancel', async () => {
    renderAnalyses();

    await waitFor(() => expect(screen.getByText('Moon Landing Hoax')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Delete: Moon Landing Hoax' }));
    expect(mockDelete).not.toHaveBeenCalled();

    // Cancelling keeps the record intact.
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockDelete).not.toHaveBeenCalled();
    expect(screen.getByText('Moon Landing Hoax')).toBeTruthy();

    // Confirming deletes it from IndexedDB and removes it from the list.
    fireEvent.click(screen.getByRole('button', { name: 'Delete: Moon Landing Hoax' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete: Moon Landing Hoax' }));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('analyses', 'fc_moon_1'));
    expect(screen.queryByText('Moon Landing Hoax')).toBeNull();
  });

  it('searches across summary snippets and distinguishes empty filter results with Reset filters', async () => {
    renderAnalyses();
    await waitFor(() => expect(screen.getByText('Moon Landing Hoax')).toBeTruthy());

    const searchInput = screen.getByLabelText('Search saved analyses');
    fireEvent.change(searchInput, { target: { value: 'retroreflector' } });
    expect(screen.getByText('Moon Landing Hoax')).toBeTruthy();
    expect(screen.queryByText('Capricorn One')).toBeNull();

    fireEvent.change(searchInput, { target: { value: 'nonexistent-term-xyz' } });
    expect(screen.getByText('No matching analyses')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByText('Moon Landing Hoax')).toBeTruthy();
    expect(screen.getByText('Capricorn One')).toBeTruthy();
  });

  it('exports theory reports with disclaimer in JSON and Markdown and media analyses via safe JSON', async () => {
    const jsonReportSpy = vi.spyOn(reportUtils, 'downloadFactCheckReport').mockImplementation(() => {});
    const mdReportSpy = vi.spyOn(reportUtils, 'downloadFactCheckMarkdown').mockImplementation(() => {});
    const safeJsonSpy = vi.spyOn(reportUtils, 'downloadSafeJson').mockImplementation(() => {});

    renderAnalyses();
    await waitFor(() => expect(screen.getByText('Moon Landing Hoax')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Export JSON: Moon Landing Hoax' }));
    expect(jsonReportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'moon',
        disclaimer: expect.stringContaining('Auto-generated'),
        metadata: {
          provider: 'xai',
          model: 'grok-3',
          notes: 'Cross-checked NASA LRO imagery.',
        },
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Export Markdown: Moon Landing Hoax' }));
    expect(mdReportSpy).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: 'Export JSON: Capricorn One' }));
    expect(safeJsonSpy).toHaveBeenCalledWith('analysis-ma_film_1', sampleMedia);
  });
});
