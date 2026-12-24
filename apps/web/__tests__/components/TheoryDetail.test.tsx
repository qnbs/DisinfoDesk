/** The bundled text comes first, and nothing is sent to a provider until somebody asks for it (#305, #308). */
import { sourcesOf } from '@/data/references';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import { configureStore } from '@reduxjs/toolkit';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { TheoryDetail } from '@/components/TheoryDetail';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { ToastProvider } from '@/contexts/ToastContext';
import deCommon from '@/locales/de/common.json';
import de from '@/locales/de/detail.json';
import enCommon from '@/locales/en/common.json';
import en from '@/locales/en/detail.json';
import { analyzeTheoryRecord, generateTheoryImageRouted, savedAnalysesOf, storedAnalysis, type StoredResult } from '@/services/aiOrchestrationService';
import settingsReducer, { setLanguage, updateSetting } from '@/store/slices/settingsSlice';
import theoriesReducer, { syncStaticData } from '@/store/slices/theoriesSlice';
import uiReducer, { addChatMessage } from '@/store/slices/uiSlice';
import type { AIProvider, Language, TheoryDetail as Detail } from '@/types';
import * as reportUtils from '@/utils/factCheckReport';
import { getStaticTheories } from '@/utils/theoryCatalog';

vi.mock('@/store/store', () => ({ persistor: { pause: vi.fn(), persist: vi.fn(), flush: vi.fn().mockResolvedValue(undefined) } }));
vi.mock('@/services/dbService', () => ({ dbService: { onClearedElsewhere: vi.fn(), setAutoCleanup: vi.fn() } }));
vi.mock('@/services/aiOrchestrationService', async (original) => ({
  ...(await original<typeof import('@/services/aiOrchestrationService')>()),
  analyzeTheoryRecord: vi.fn(), generateTheoryImageRouted: vi.fn(), storedAnalysis: vi.fn(), savedAnalysesOf: vi.fn(),
}));

const TEXTS = { de, en };
const common = { de: deCommon, en: enCommon };
const makeStore = () => configureStore({ reducer: { settings: settingsReducer, theories: theoriesReducer, ui: uiReducer } });
let store: ReturnType<typeof makeStore>;
const theoryOf = (language: Language) => getStaticTheories(language).find(({ relatedIds }) => relatedIds?.length)!;
const detailOf = (language: Language): Detail => ({
  ...theoryOf(language), fullDescription: 'FULL TEXT', originStory: 'ORIGIN TEXT', evidenceFor: 'FOR', debunking: 'AGAINST',
  scientificConsensus: 'EXPERTS', uncertainty: 'UNKNOWN', claims: ['CLAIM'], evidenceTier: 'LIMITED',
  sources: [{ title: 'Page', url: 'https://example.org/page', sourceType: 'WEB', provenance: 'RETRIEVED' }],
});

async function open(language: Language, { id = theoryOf(language).id, provider = 'gemini' as AIProvider } = {}) {
  await i18n.changeLanguage(language);
  store = makeStore();
  store.dispatch(setLanguage(language));
  store.dispatch(updateSetting({ key: 'aiProvider', value: provider }));
  store.dispatch(syncStaticData());
  await act(async () => void render(
    <Provider store={store}>
      <SettingsProvider><LanguageProvider><ToastProvider>
        <MemoryRouter initialEntries={[`/archive/${id}`]}>
          <Routes>
            <Route path="/archive/:theoryId" element={<TheoryDetail />} />
            <Route path="/archive" element={<p>archive</p>} />
            <Route path="*" element={<p>elsewhere</p>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider></LanguageProvider></SettingsProvider>
    </Provider>,
  ));
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.spyOn(secureApiKeyService, 'hasProviderKey').mockResolvedValue(true);
  vi.mocked(analyzeTheoryRecord).mockReset();
  vi.mocked(generateTheoryImageRouted).mockReset();
  vi.mocked(storedAnalysis).mockReset().mockResolvedValue(null);
  vi.mocked(savedAnalysesOf).mockReset().mockResolvedValue([]);
});
afterEach(cleanup);

describe.each(['de', 'en'] as const)('detail page (%s)', (language) => {
  const texts = TEXTS[language];
  const theory = theoryOf(language);

  it('shows the bundled text with its limits', async () => {
    const plain = getStaticTheories(language).find((entry) => !sourcesOf(entry).length)!;
    await open(language, { id: plain.id });
    expect(screen.getByRole('heading', { level: 1, name: plain.title })).toBeInTheDocument();
    expect(screen.getByText(plain.shortDescription)).toBeInTheDocument();
    expect(screen.getByText(texts.limits)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: texts.furtherReading })).toBeNull();
  });

  // #368: an entry with read sources lists them and no longer claims to have none.
  it('lists the sources of an entry that has them', async () => {
    const sourced = getStaticTheories(language).find((entry) => sourcesOf(entry).length)!;
    await open(language, { id: sourced.id });
    expect(screen.getByText(texts.limitsWithSources)).toBeInTheDocument();
    expect(screen.queryByText(texts.limits)).toBeNull();
    const region = within(screen.getByRole('region', { name: texts.furtherReading }));
    expect(region.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(sourcesOf(sourced).map(({ url }) => url));
  });

  it('asks no provider when it is opened', async () => {
    await open(language);
    expect(storedAnalysis).toHaveBeenCalledWith(theory.id);
    expect(analyzeTheoryRecord).not.toHaveBeenCalled();
  });

  it('says where the text goes before it is sent', async () => {
    await open(language, { provider: 'anthropic' });
    expect(screen.getByText(texts.analysis.sends.replace('{{provider}}', 'Anthropic'))).toBeInTheDocument();
    await act(async () => void store.dispatch(updateSetting({ key: 'hybridExecutionMode', value: 'heuristics-only' })));
    expect(screen.getByText(texts.analysis.onDevice)).toBeInTheDocument();
    cleanup();
    await open(language, { provider: 'chrome' });
    expect(screen.getByText(texts.analysis.onDevice)).toBeInTheDocument();
  });

  it('creates an analysis on request and shows it', async () => {
    vi.mocked(analyzeTheoryRecord).mockResolvedValue({ detail: detailOf(language), language });
    await open(language);
    await act(async () => void fireEvent.click(button(texts.analysis.create)));
    expect(analyzeTheoryRecord).toHaveBeenCalledOnce();
    for (const text of ['FULL TEXT', 'ORIGIN TEXT', 'FOR', 'AGAINST', 'EXPERTS', 'UNKNOWN', 'CLAIM']) expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Page' })).toHaveAttribute('href', 'https://example.org/page');
  });

  it('shows a stored analysis without a request, and repeats it only on request', async () => {
    vi.mocked(storedAnalysis).mockResolvedValue({ detail: detailOf(language), language });
    await open(language);
    expect(screen.getByText('FULL TEXT')).toBeInTheDocument();
    expect(analyzeTheoryRecord).not.toHaveBeenCalled();
    vi.mocked(analyzeTheoryRecord).mockResolvedValue({ detail: { ...detailOf(language), fullDescription: 'NEW TEXT' }, language });
    await act(async () => void fireEvent.click(button(texts.analysis.refresh)));
    expect(vi.mocked(analyzeTheoryRecord).mock.calls[0][2]).toMatchObject({ forceRefresh: true });
    expect(screen.getByText('NEW TEXT')).toBeInTheDocument();
  });

  it('exports a saved deterministic assessment with its engine and a catalog disclaimer', async () => {
    const download = vi.spyOn(reportUtils, 'downloadFactCheckReport').mockImplementation(() => undefined);
    vi.mocked(storedAnalysis).mockResolvedValue({
      detail: detailOf(language), language,
      execution: {
        schemaVersion: 1, taskId: 'analyzeTheory', requestedMode: 'heuristics-only',
        requestedEngine: 'deterministic-heuristic', actualEngine: 'deterministic-heuristic', providerId: 'heuristic',
        modelOrRuleVersion: 'evidence-claim-adv-v1', retrievalMode: 'local-lexical',
        sourceIds: [theory.id], abstained: false, limitations: [], timestamp: 1, analysisId: 'assessment-1', cacheKey: 'internal-cache-key',
      },
    });
    try {
      await open(language);
      fireEvent.click(button(texts.report));
      expect(download).toHaveBeenCalledWith(expect.objectContaining({
        disclaimer: texts.deterministicReportDisclaimer,
        metadata: expect.objectContaining({ actualEngine: 'deterministic-heuristic', analysisId: 'assessment-1' }),
      }));
      expect(analyzeTheoryRecord).not.toHaveBeenCalled();
    } finally {
      download.mockRestore();
    }
  });

  it('keeps a stored analysis if repeating it fails', async () => {
    vi.mocked(storedAnalysis).mockResolvedValue({ detail: detailOf(language), language });
    vi.mocked(analyzeTheoryRecord).mockRejectedValue(new Error('NETWORK'));
    await open(language);
    await act(async () => void fireEvent.click(button(texts.analysis.refresh)));
    expect(screen.getByRole('alert')).toHaveTextContent(texts.analysis.failed);
    expect(screen.getByText('FULL TEXT')).toBeInTheDocument();
  });

  it('shows a failure as a failure, and names the cause if it can be acted on', async () => {
    vi.mocked(analyzeTheoryRecord).mockRejectedValue(new Error('PROVIDER_MODEL_NOT_FOUND'));
    await open(language);
    await act(async () => void fireEvent.click(button(texts.analysis.create)));
    expect(screen.getByRole('alert').textContent).toMatch(/Modell|model/);
    expect(screen.queryByText('-')).toBeNull();
  });

  it('shows a stored analysis of the other language, and says so', async () => {
    const other = language === 'de' ? 'en' : 'de';
    vi.mocked(storedAnalysis).mockResolvedValue({ detail: detailOf(language), language: other });
    await open(language);
    expect(screen.getByText(texts.analysis.otherLanguage)).toBeInTheDocument();
    for (const text of ['FULL TEXT', 'ORIGIN TEXT', 'FOR', 'AGAINST', 'EXPERTS', 'UNKNOWN', 'CLAIM']) expect(screen.getByText(text).closest('[lang]')).toHaveAttribute('lang', other);
  });

  it('does not let a slow storage replace a new analysis', async () => {
    let finish!: (stored: StoredResult) => void;
    vi.mocked(storedAnalysis).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    vi.mocked(analyzeTheoryRecord).mockResolvedValue({ detail: detailOf(language), language });
    await open(language);
    await act(async () => void fireEvent.click(button(texts.analysis.create)));
    await act(async () => finish({ detail: { ...detailOf(language), fullDescription: 'OLD TEXT' }, language }));
    expect(screen.getByText('FULL TEXT')).toBeInTheDocument();
    expect(screen.queryByText('OLD TEXT')).toBeNull();
  });

  describe('while a request is running', () => {
    let finish!: (detail: Detail) => void;
    let fail!: (error: Error) => void;
    beforeEach(async () => {
      vi.mocked(analyzeTheoryRecord).mockReturnValue(new Promise((resolve, reject) => {
        finish = (detail) => resolve({ detail, language });
        fail = reject;
      }));
      await open(language);
      button(texts.analysis.create).focus();
      await act(async () => void fireEvent.click(button(texts.analysis.create)));
    });
    afterEach(async () => act(async () => finish(detailOf(language))));

    it('keeps the focus on the button, which is busy', async () => {
      expect(button(texts.analysis.running)).toHaveFocus();
      expect(button(texts.analysis.running)).toHaveAttribute('aria-busy', 'true');
      await act(async () => finish(detailOf(language)));
      expect(button(texts.analysis.refresh)).toHaveFocus();
    });

    it('does not start another one, not even after leaving the page and coming back', async () => {
      fireEvent.click(button(texts.analysis.running));
      cleanup();
      await open(language);
      fireEvent.click(button(texts.analysis.running));
      expect(analyzeTheoryRecord).toHaveBeenCalledOnce();
      await act(async () => finish(detailOf(language)));
      expect(screen.getByText('FULL TEXT')).toBeInTheDocument();
    });

    it('can be started again after it has failed', async () => {
      await act(async () => fail(new Error('NETWORK')));
      expect(screen.getByRole('alert')).toBeInTheDocument();
      vi.mocked(analyzeTheoryRecord).mockResolvedValue({ detail: detailOf(language), language });
      await act(async () => void fireEvent.click(button(texts.analysis.create)));
      expect(screen.getByText('FULL TEXT')).toBeInTheDocument();
    });
  });

  it('works without storage', async () => {
    vi.mocked(storedAnalysis).mockRejectedValue(new Error('blocked'));
    await open(language);
    expect(button(texts.analysis.create)).toBeEnabled();
  });

  it('lists related entries as links', async () => {
    await open(language);
    const links = within(screen.getByRole('region', { name: texts.related })).getAllByRole('link');
    const related = getStaticTheories(language).filter(({ id }) => theory.relatedIds!.includes(id));
    expect(links.map((link) => link.getAttribute('href'))).toEqual(related.map(({ id }) => `/archive/${id}`));
  });

  it('opens the chat with a question that presupposes no answer', async () => {
    await open(language);
    fireEvent.click(button(texts.discuss));
    expect(store.getState().ui.chat).toMatchObject({ activeContextId: theory.id, input: expect.stringContaining(theory.title) });
    expect(texts.question).not.toMatch(/widerspr|contradict|debunk|widerleg/i);
    expect(screen.getByText('elsewhere')).toBeInTheDocument();
  });

  it('asks before it replaces a conversation on another subject', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await open(language);
    act(() => void store.dispatch(addChatMessage({ role: 'user', text: 'Mine', timestamp: 1 })));
    fireEvent.click(button(texts.discuss));
    expect(store.getState().ui.chat.messages).toHaveLength(1);
    expect(screen.queryByText('elsewhere')).toBeNull();
    confirm.mockReturnValue(true);
    fireEvent.click(button(texts.discuss));
    expect(store.getState().ui.chat).toMatchObject({ activeContextId: theory.id, messages: [] });
    expect(confirm).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });

  it('says that the text goes to OpenRouter and to the host of the model, not that it stays on the device', async () => {
    await open(language, { provider: 'openrouter' });
    expect(screen.getByText(texts.analysis.openrouter)).toBeInTheDocument();
    expect(screen.queryByText(texts.analysis.onDevice)).toBeNull();
  });

  it('marks a picture as made by an AI', async () => {
    vi.mocked(generateTheoryImageRouted).mockResolvedValue('data:image/png;base64,AA==');
    await open(language);
    expect(screen.queryByRole('img')).toBeNull();
    const section = within(screen.getByRole('region', { name: texts.image.title }));
    expect(section.getByText(texts.analysis.sends.replace('{{provider}}', 'Google'))).toBeInTheDocument();
    await act(async () => void fireEvent.click(button(texts.image.create)));
    expect(screen.getByRole('img', { name: texts.image.alt.replace('{{title}}', theory.title) })).toBeInTheDocument();
    expect(screen.getByText(texts.image.mark)).toBeInTheDocument();
    expect(section.getByText(common[language].aiDisclaimerText)).toBeInTheDocument();
  });

  it('locks pictures with a provider that cannot make them, says why, and leads to the settings', async () => {
    await open(language, { provider: 'openrouter' });
    expect(button(texts.image.create)).toBeDisabled();
    const section = within(screen.getByRole('region', { name: texts.image.title }));
    expect(section.getByText(/OpenRouter.*Google Gemini/)).toBeInTheDocument();
    fireEvent.click(section.getByRole('link'));
    expect(store.getState().settings.activeTab).toBe('INTELLIGENCE');
    expect(store.getState().settings.config.aiProvider).toBe('openrouter');
    expect(screen.getByText('elsewhere')).toBeInTheDocument();
  });

  it('shows no value without a method', async () => {
    await open(language);
    const meaningfulContent = document.body.cloneNode(true) as HTMLElement;
    meaningfulContent.querySelectorAll('[aria-hidden="true"]').forEach((element) => element.remove());
    // The description may quote a number with a source, such as the share of people who believe a claim.
    expect(meaningfulContent.textContent?.replaceAll(theoryOf(language).shortDescription, '')).not.toMatch(/\b\d+ ?(\/ ?100|%)/);
    expect(JSON.stringify(texts)).not.toMatch(/Suchanfragen|search queries|trends|Gemini 2\.5|matrix|Akte|case ?file|geheim/i);
    expect(document.querySelector('canvas')).toBeNull();
  });

  it('says so if there is no such entry', async () => {
    await open(language, { id: 'none' });
    expect(screen.getByRole('heading', { name: texts.notFound })).toBeInTheDocument();
    await act(async () => void fireEvent.click(button(texts.back)));
    expect(screen.getByText('archive')).toBeInTheDocument();
  });

  it('renders the qualitative Evidence Rubric for competing sources (t11) and uncurated entries, plus the 32-portal Research Landscape drawer (#145, #375, #400, #401)', async () => {
    // 1. Entry with competing peer-reviewed scholarship (t11 Younger Dryas)
    await open(language, { id: 't11' });
    const rubric = within(screen.getByRole('region', { name: texts.rubric.title }));
    expect(rubric.getByText(texts.rubric.posture.COMPETING_EVIDENCE.label)).toBeInTheDocument();
    expect(rubric.getByText(texts.rubric.directness.PEER_REVIEWED)).toBeInTheDocument();
    expect(rubric.getByText(texts.rubric.absenceRule)).toBeInTheDocument();

    // 2. Collapsible Pluralistic Research Landscape (32 discovery portals, zero network calls)
    const landscapeBtn = screen.getByRole('button', {
      name: (name) => name.includes(texts.landscape.title),
    });
    expect(landscapeBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(landscapeBtn);
    expect(landscapeBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(texts.landscape.disclaimer)).toBeInTheDocument();
    const altChip = screen.getByRole('button', { name: texts.landscape.categories.alternative_and_leaks });
    expect(altChip.className).toContain('min-h-11');
    fireEvent.click(altChip);
    expect(screen.getByRole('link', { name: /Wikispooks/ })).toHaveAttribute('href', 'https://wikispooks.com/');
    expect(analyzeTheoryRecord).not.toHaveBeenCalled();

    // 3. Uncurated entry renders honest NO_CURATED_SOURCES posture without claiming falsity
    cleanup();
    const plain = getStaticTheories(language).find((entry) => !sourcesOf(entry).length)!;
    await open(language, { id: plain.id });
    const plainRubric = within(screen.getByRole('region', { name: texts.rubric.title }));
    expect(plainRubric.getByText(texts.rubric.posture.NO_CURATED_SOURCES.label)).toBeInTheDocument();
    expect(plainRubric.getByText(texts.rubric.absenceRule)).toBeInTheDocument();
  });
});

describe.each(['de', 'en'] as const)('an entry that is no longer in the catalog (%s)', (language) => {
  const texts = TEXTS[language];

  it('is explained instead of reported as missing', async () => {
    await open(language, { id: 't1' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(language === 'de' ? 'Die flache Erde' : 'Flat Earth');
    expect(screen.getByText(texts.retired.text)).toBeInTheDocument();
    expect(screen.queryByText(texts.notFound)).not.toBeInTheDocument();
    expect(screen.queryByText(texts.retired.saved)).not.toBeInTheDocument();
  });

  it('says so when the storage cannot be read', async () => {
    vi.mocked(savedAnalysesOf).mockRejectedValue(new Error('storage'));
    await open(language, { id: 't1' });
    expect(await screen.findByRole('alert')).toHaveTextContent(texts.retired.unreadable);
  });

  it('still shows the stored analysis and notes, but offers no new analysis', async () => {
    const other = language === 'de' ? 'en' : 'de';
    const detail = { ...detailOf(language), id: 't1' };
    vi.mocked(savedAnalysesOf).mockResolvedValue([
      { detail, language: other, notes: 'MY NOTES' },
      { detail: { ...detail, fullDescription: 'OLDER TEXT' }, language },
    ]);
    await open(language, { id: 't1' });
    expect(await screen.findByText('FULL TEXT')).toBeInTheDocument();
    expect(screen.getByText('OLDER TEXT')).toBeInTheDocument();
    expect(screen.getByText('MY NOTES')).toBeInTheDocument();
    expect(screen.queryByText(texts.analysis.otherLanguage)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: texts.analysis.refresh })).not.toBeInTheDocument();
    const download = vi.spyOn(reportUtils, 'downloadFactCheckReport').mockImplementation(() => undefined);
    fireEvent.click(screen.getAllByRole('button', { name: texts.report })[0]);
    expect(download.mock.calls[0][0]).toMatchObject({ id: 't1', metadata: expect.objectContaining({ notes: 'MY NOTES' }) });
    download.mockRestore();
  });
});
