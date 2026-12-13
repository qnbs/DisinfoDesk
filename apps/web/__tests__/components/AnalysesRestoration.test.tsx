/** Saved Analyses (#471, #472): incremental batching, state/focus restoration across TheoryDetail & MediaDetail, and 44px controls. */
import { configureStore } from '@reduxjs/toolkit';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { MyAnalyses } from '@/components/MyAnalyses';
import { TheoryDetail } from '@/components/TheoryDetail';
import { MediaDetail } from '@/components/MediaDetail';
import { MEDIA_ITEMS } from '@/constants';
import { THEORIES_EN } from '@/data/index';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { clearCollectionSnapshots, createCollectionReturnState } from '@/hooks/useCollectionRestoration';
import { dbService } from '@/services/dbService';
import { getContextualCommandsSnapshot } from '@/utils/contextualCommands';
import type { Language, StoredAnalysis, StoredMediaAnalysis } from '@/types';
import deAnalyses from '@/locales/de/analyses.json';
import enAnalyses from '@/locales/en/analyses.json';
import deDetail from '@/locales/de/detail.json';
import enDetail from '@/locales/en/detail.json';
import deList from '@/locales/de/list.json';
import enList from '@/locales/en/list.json';
import deNav from '@/locales/de/nav.json';
import enNav from '@/locales/en/nav.json';
import deSearch from '@/locales/de/search.json';
import enSearch from '@/locales/en/search.json';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import theoriesReducer from '@/store/slices/theoriesSlice';
import uiReducer from '@/store/slices/uiSlice';

vi.mock('@/components/useMediaAnalysis', () => ({
  useMediaAnalysis: () => ({
    analysis: null,
    loading: false,
    available: false,
    create: vi.fn(),
    isHistorical: false,
  }),
}));

vi.mock('@/components/TheoryAnalysis', () => ({
  TheoryAnalysis: () => <div data-testid="theory-analysis-stub" />,
}));

vi.mock('@/components/TheoryImage', () => ({
  TheoryImage: () => null,
}));

function makeTheoryRecord(index: number, language: Language, customTitle?: string): StoredAnalysis {
  const theory = THEORIES_EN[index % THEORIES_EN.length];
  const defaultTitle = index === 0
    ? `Saved Alpha ${theory.title}`
    : `Saved Theory Analysis ${String(index).padStart(2, '0')}`;
  return {
    id: index === 0 ? theory.id : `${theory.id}-copy-${index}`,
    title: customTitle ?? defaultTitle,
    timestamp: 1_700_000_000_000 + index * 1000,
    language,
    data: {
      ...theory,
      fullDescription: `Description ${index}`,
      originStory: 'Origin',
      claims: ['Claim 1'],
      debunking: 'Debunk',
      scientificConsensus: 'Consensus',
      sources: [],
    },
  };
}

function makeMediaRecord(index: number, language: Language): StoredMediaAnalysis {
  const item = MEDIA_ITEMS[index % MEDIA_ITEMS.length];
  return {
    id: item.id,
    title: item.title,
    timestamp: 1_700_000_500_000 + index * 1000,
    language,
    mediaType: item.type,
    data: {
      plotSummary: 'Plot summary',
      hiddenSymbolism: 'Symbolism',
      predictiveProgramming: 'Programming',
      realWorldParallels: 'Parallels',
    },
  };
}

async function renderAnalysesFlow(
  language: Language,
  theories: StoredAnalysis[],
  media: StoredMediaAnalysis[],
  initialEntries: (string | { pathname: string; state?: unknown })[] = ['/analyses'],
) {
  vi.spyOn(dbService, 'getAll').mockImplementation(async (storeName) => {
    if (storeName === 'analyses') return theories as never[];
    if (storeName === 'media_analyses') return media as never[];
    return [];
  });

  await i18n.changeLanguage(language);
  const store = configureStore({
    reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer },
  });
  store.dispatch(setLanguage(language));

  return render(
    <Provider store={store}>
      <LanguageProvider>
        <SettingsProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={initialEntries}>
              <div id="route-scroll-container">
                <Routes>
                  <Route path="/analyses" element={<MyAnalyses />} />
                  <Route path="/archive/:theoryId" element={<TheoryDetail />} />
                  <Route path="/media/:mediaId" element={<MediaDetail />} />
                </Routes>
              </div>
            </MemoryRouter>
          </ToastProvider>
        </SettingsProvider>
      </LanguageProvider>
    </Provider>,
  );
}

function formatShowing(template: string, shown: number, total: number): string {
  return `(${template.replace('{{shown}}', String(shown)).replace('{{total}}', String(total))})`;
}

beforeEach(() => {
  clearCollectionSnapshots();
});

afterEach(() => {
  cleanup();
  clearCollectionSnapshots();
  vi.restoreAllMocks();
});

describe.each([
  ['de', deAnalyses, deDetail, deList, deNav, deSearch],
  ['en', enAnalyses, enDetail, enList, enNav, enSearch],
] as const)('Saved Analyses restoration & continuous browsing (%s)', (language, analysesTexts, detailTexts, listTexts, navTexts, searchTexts) => {
  it('batches long lists incrementally with CollectionFooter, truthful showing stats, and 44px touch targets (#472)', async () => {
    const theories = Array.from({ length: 15 }, (_, idx) => makeTheoryRecord(idx, language));
    await renderAnalysesFlow(language, theories, []);

    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(12);
    });
    expect(screen.getByTestId('analyses-showing-stat')).toHaveTextContent(
      formatShowing(analysesTexts.stats.showing, 12, 15),
    );

    const loadMoreBtn = screen.getByRole('button', { name: analysesTexts.actions.loadMore });
    fireEvent.click(loadMoreBtn);

    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(15);
    });
    expect(screen.queryByTestId('analyses-showing-stat')).toBeNull();
    expect(screen.getByRole('button', { name: listTexts.continuous.backToTop })).toBeInTheDocument();

    const searchInput = screen.getByLabelText(analysesTexts.searchLabel);
    fireEvent.change(searchInput, { target: { value: 'Saved' } });
    const clearBtn = screen.getByRole('button', { name: analysesTexts.actions.clearSearch });
    expect(clearBtn.className).toContain('min-h-11');
    expect(clearBtn.className).toContain('min-w-11');
  });

  it('restores filter, search, sort, loaded range, row order, and focus when returning from TheoryDetail (#471)', async () => {
    const matchingTheories = Array.from({ length: 14 }, (_, idx) => makeTheoryRecord(idx, language));
    const excludedTheory = makeTheoryRecord(14, language, 'Unrelated Archive Entry');
    const media = [makeMediaRecord(0, language)];
    await renderAnalysesFlow(language, [...matchingTheories, excludedTheory], media);

    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(12);
    });
    expect(screen.getByTestId('analyses-showing-stat')).toHaveTextContent(
      formatShowing(analysesTexts.stats.showing, 12, 16),
    );

    // Expand past the initial batch first so the filter reset back to 12 is directly observable.
    fireEvent.click(screen.getByRole('button', { name: analysesTexts.actions.loadMore }));
    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(16);
    });

    fireEvent.click(screen.getByRole('button', { name: analysesTexts.filter.theory }));
    fireEvent.change(screen.getByLabelText(analysesTexts.searchLabel), { target: { value: 'Saved' } });
    fireEvent.change(screen.getByLabelText(analysesTexts.sort.fieldLabel), { target: { value: 'title' } });
    fireEvent.click(screen.getByRole('button', { name: analysesTexts.sort.newestFirst }));

    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(12);
    });
    expect(screen.getByTestId('analyses-showing-stat')).toHaveTextContent(
      formatShowing(analysesTexts.stats.showing, 12, 14),
    );

    fireEvent.click(screen.getByRole('button', { name: analysesTexts.actions.loadMore }));
    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(14);
    });
    expect(screen.getByTestId('analyses-showing-stat')).toHaveTextContent(
      formatShowing(analysesTexts.stats.showing, 14, 14),
    );

    const getAnchorOrder = () =>
      Array.from(document.querySelectorAll('[data-navigation-anchor]')).map((el) => el.getAttribute('data-navigation-anchor'));
    const expectedOrder = getAnchorOrder();
    const target = matchingTheories[0];
    expect(expectedOrder[0]).toBe(target.id);

    const openBtn = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="analysis:${target.id}"]`);
    expect(openBtn).not.toBeNull();
    openBtn?.focus();
    if (openBtn) fireEvent.click(openBtn);

    const backBtn = await screen.findByRole('button', { name: detailTexts.backToAnalyses });
    const backCommand = getContextualCommandsSnapshot().find((command) => command.id === 'ctx-theory-back');
    expect(backCommand?.title).toBe(searchTexts.context.backToAnalyses);
    expect(backCommand?.subtitle).toBe(navTexts.analyses);
    expect(backCommand?.aliases).toContain('analyses');
    fireEvent.click(backBtn);

    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(14);
    });
    expect(screen.getByRole('button', { name: analysesTexts.filter.theory })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(analysesTexts.searchLabel)).toHaveValue('Saved');
    expect(screen.getByLabelText(analysesTexts.sort.fieldLabel)).toHaveValue('title');
    expect(screen.getByRole('button', { name: analysesTexts.sort.oldestFirst })).toBeInTheDocument();
    expect(getAnchorOrder()).toEqual(expectedOrder);
    const restoredBtn = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="analysis:${target.id}"]`);
    expect(restoredBtn).toHaveFocus();
  });

  it('aligns TheoryNotFound and direct fallback contextual commands with the resolved return target', async () => {
    const returnFromAnalysesState = createCollectionReturnState('analyses', 'missing-snapshot', '/analyses');
    await renderAnalysesFlow(language, [], [], [
      { pathname: '/archive/nonexistent-theory-id', state: returnFromAnalysesState },
    ]);

    expect(await screen.findByRole('button', { name: detailTexts.backToAnalyses })).toBeInTheDocument();
    const notFoundBackCommand = getContextualCommandsSnapshot().find((command) => command.id === 'ctx-theory-back');
    expect(notFoundBackCommand?.title).toBe(searchTexts.context.backToAnalyses);
    expect(notFoundBackCommand?.subtitle).toBe(navTexts.analyses);

    cleanup();
    await renderAnalysesFlow(language, [], [], [`/archive/${THEORIES_EN[0].id}`]);
    const archiveBackCommand = getContextualCommandsSnapshot().find((command) => command.id === 'ctx-theory-back');
    expect(archiveBackCommand?.title).toBe(searchTexts.context.backToArchive);
    expect(archiveBackCommand?.subtitle).toBe(navTexts.archive);

    cleanup();
    await renderAnalysesFlow(language, [], [], [`/media/${MEDIA_ITEMS[0].id}`]);
    const mediaBackCommand = getContextualCommandsSnapshot().find((command) => command.id === 'ctx-media-back');
    expect(mediaBackCommand?.title).toBe(searchTexts.context.backToMedia);
    expect(mediaBackCommand?.subtitle).toBe(navTexts.media);
  });

  it('returns to Saved Analyses with restored media filter, command label, and focus from MediaDetail (#471)', async () => {
    const theories = [makeTheoryRecord(0, language)];
    const media = [makeMediaRecord(0, language)];
    await renderAnalysesFlow(language, theories, media);

    await waitFor(() => {
      expect(document.querySelectorAll('[data-navigation-anchor]')).toHaveLength(2);
    });

    fireEvent.click(screen.getByRole('button', { name: analysesTexts.filter.media }));
    const openBtn = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="analysis:${media[0].id}"]`);
    expect(openBtn).not.toBeNull();
    openBtn?.focus();
    if (openBtn) fireEvent.click(openBtn);

    const backBtn = await screen.findByRole('button', { name: detailTexts.backToAnalyses });
    const backCommand = getContextualCommandsSnapshot().find((command) => command.id === 'ctx-media-back');
    expect(backCommand?.title).toBe(searchTexts.context.backToAnalyses);
    expect(backCommand?.subtitle).toBe(navTexts.analyses);
    fireEvent.click(backBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: analysesTexts.filter.media })).toHaveAttribute('aria-pressed', 'true');
      const restoredBtn = document.querySelector<HTMLButtonElement>(`[data-navigation-focus-key="analysis:${media[0].id}"]`);
      expect(restoredBtn).not.toBeNull();
      expect(restoredBtn).toHaveFocus();
    });
  });
});
