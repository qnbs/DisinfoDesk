import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import { LanguageProvider } from '@/contexts/LanguageContext';
import i18n from '@/i18n/init';
import { FactCheckWizard } from '@/components/FactCheckWizard';
import { getStaticTheories } from '@/utils/theoryCatalog';
import * as reportUtils from '@/utils/factCheckReport';
import { DEFAULT_SETTINGS } from '@/config/system';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import { clearFactCheckDraft, saveFactCheckDraft } from '@/utils/factCheckDraft';

const mockUseAnalyzeTheoryQuery = vi.fn();
const mockSaveAnalysis = vi.fn();
const hasKey = vi.fn();
const mockGetAnalysis = vi.fn();

vi.mock('@/store/api/aiApi', () => ({
  useAnalyzeTheoryQuery: (...args: unknown[]) => mockUseAnalyzeTheoryQuery(...args),
}));

vi.mock('@/services/dbService', () => ({
  dbService: {
    saveAnalysis: (...args: unknown[]) => mockSaveAnalysis(...args),
    getAnalysis: () => mockGetAnalysis(),
  },
}));

const renderWizard = async () => {
  const store = configureStore({ reducer: { settings: settingsReducer } });
  store.dispatch(setLanguage('en'));
  const view = render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/factcheck']}>
          <FactCheckWizard />
        </MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
  // The check for a stored key.
  await act(async () => {});
  return view;
};

describe('FactCheckWizard (#380)', () => {
  beforeEach(async () => {
    clearFactCheckDraft();
    vi.spyOn(secureApiKeyService, 'hasProviderKey').mockImplementation(hasKey);
    hasKey.mockReset().mockResolvedValue(true);
    mockGetAnalysis.mockReset().mockResolvedValue(null);
    mockSaveAnalysis.mockReset().mockResolvedValue(undefined);
    mockUseAnalyzeTheoryQuery.mockReset().mockReturnValue({
      data: undefined,
      currentData: undefined,
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: vi.fn(),
    });
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    cleanup();
    clearFactCheckDraft();
    vi.restoreAllMocks();
  });

  it('does not auto-focus text-entry controls on mount so mobile virtual keyboards stay closed (#224, #222)', async () => {
    await renderWizard();

    const searchInput = screen.getByLabelText(/Search theories/i);
    const notesTextarea = screen.getByLabelText(/Researcher Notes/i);
    expect(searchInput).not.toHaveFocus();
    expect(notesTextarea).not.toHaveFocus();
    expect(document.activeElement).not.toBeInstanceOf(HTMLInputElement);
    expect(document.activeElement).not.toBeInstanceOf(HTMLTextAreaElement);

    // Intentional user interaction still works cleanly.
    searchInput.focus();
    fireEvent.change(searchInput, { target: { value: 'Moon' } });
    expect(searchInput).toHaveFocus();
    expect(searchInput).toHaveValue('Moon');
  });

  it('explains the missing key before a request and uses the rules for this entry only', async () => {
    hasKey.mockResolvedValue(false);
    const [first, second] = getStaticTheories('en');
    await renderWizard();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.title.slice(0, 12)) }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^Next/ })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    expect(await screen.findByText('No AI provider is set up')).toBeInTheDocument();
    expect(mockUseAnalyzeTheoryQuery.mock.calls.every(([, { skip }]) => skip)).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Continue without AI' }));
    expect(mockUseAnalyzeTheoryQuery).toHaveBeenLastCalledWith(expect.objectContaining({ hybridExecutionMode: 'heuristics-only' }), { skip: false });

    fireEvent.click(screen.getByRole('button', { name: /^Back/ }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(second.title.slice(0, 12)) }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^Next/ })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    expect(await screen.findByText('No AI provider is set up')).toBeInTheDocument();
    expect(mockUseAnalyzeTheoryQuery.mock.calls.at(-1)?.[1]).toEqual({ skip: true });
  });

  it('sends nothing before the check for a key has finished, and needs no key for a stored analysis', async () => {
    let answer!: (value: boolean) => void;
    hasKey.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const [first] = getStaticTheories('en');
    const { aiConfigFromSettings, analysisRequestKey } = await import('@/services/aiOrchestrationService');
    const cacheKey = analysisRequestKey(first, 'en', aiConfigFromSettings(DEFAULT_SETTINGS));
    mockGetAnalysis.mockResolvedValue({ language: 'en', data: { id: first.id, sources: [] }, execution: { taskId: 'analyzeTheory', actualEngine: 'cloud-api', cacheKey } });
    await renderWizard();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.title.slice(0, 12)) }));
    const next = screen.getByRole('button', { name: /^Next/ });
    expect(next).toBeDisabled();

    answer(false);
    await waitFor(() => expect(next).toBeEnabled());
    fireEvent.click(next);
    expect(screen.queryByText('No AI provider is set up')).toBeNull();
    expect(mockUseAnalyzeTheoryQuery.mock.calls.at(-1)?.[1]).toEqual({ skip: false });
  });

  it('restores saved draft without automatically triggering an AI query', async () => {
    const first = getStaticTheories('en')[0];
    saveFactCheckDraft({ theoryId: first.id, searchQuery: '', notes: 'Verify dates' });

    await renderWizard();

    expect(screen.getByRole('status').textContent).toContain('Previous draft restored');
    expect((screen.getByLabelText(/Researcher Notes/i) as HTMLTextAreaElement).value).toBe('Verify dates');
    // Query must stay skipped on restore (no automatic billable AI call).
    const lastCall = mockUseAnalyzeTheoryQuery.mock.calls.at(-1);
    expect(lastCall?.[1]).toEqual({ skip: true });
  });

  it('resets analysisTriggered when switching theories after navigating back so no automatic AI call fires', async () => {
    const theories = getStaticTheories('en');
    const refetch = vi.fn();
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => {
      const result = opts.skip
        ? undefined
        : {
            id: theories[0].id,
            fullDescription: 'Detailed analysis text.',
            originStory: 'Origin note.',
            claims: ['Claim A'],
            debunking: 'Counter-evidence.',
            scientificConsensus: 'Consensus text.',
            sources: [],
          };
      return {
        data: result,
        currentData: result,
        isLoading: false,
        isFetching: false,
        error: undefined,
        refetch,
      };
    });

    await renderWizard();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(theories[0].title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(mockUseAnalyzeTheoryQuery.mock.calls.at(-1)?.[1]).toEqual({ skip: false });

    // Go back to Step 1 and select a different theory -> must skip AI call until Next is clicked again.
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(theories[1].title, 'i') }));
    expect(mockUseAnalyzeTheoryQuery.mock.calls.at(-1)?.[1]).toEqual({ skip: true });
  });

  it('shows recovery actions when AI analysis fails and retries on explicit click', async () => {
    const first = getStaticTheories('en')[0];
    const refetch = vi.fn();
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      data: undefined,
      currentData: undefined,
      isLoading: false,
      isFetching: false,
      error: opts.skip ? undefined : { message: 'API key missing' },
      refetch,
    }));

    await renderWizard();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Open AI Settings/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Inspect Archive Entry/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Retry Analysis/i }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('guards unsafe source URLs, attributes reports to analysis.origin, persists notes on save, and allows returning from Export', async () => {
    const first = getStaticTheories('en')[0];
    const jsonSpy = vi.spyOn(reportUtils, 'downloadFactCheckReport').mockImplementation(() => {});
    const mdSpy = vi.spyOn(reportUtils, 'downloadFactCheckMarkdown').mockImplementation(() => {});

    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => {
      const result = opts.skip
        ? undefined
        : {
            id: first.id,
            fullDescription: 'Summary body.',
            originStory: 'Historical origin.',
            claims: ['Claim 1'],
            debunking: 'Counter-evidence.',
            scientificConsensus: 'Scientific consensus.',
            origin: { provider: 'anthropic', model: 'claude-3-5-sonnet', promptVersion: 2, retrieved: true },
            sources: [
              { title: 'Trusted Paper', url: 'https://example.org/paper', sourceType: 'PAPER', provenance: 'GROUNDED' },
              { title: 'Malicious Link', url: 'javascript:alert(1)', sourceType: 'WEB', provenance: 'SUGGESTED' },
            ],
          };
      return {
        data: result,
        currentData: result,
        isLoading: false,
        isFetching: false,
        error: undefined,
        refetch: vi.fn(),
      };
    });

    await renderWizard();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.title, 'i') }));
    const notesInput = screen.getByLabelText(/Researcher Notes/i) as HTMLTextAreaElement;
    expect(notesInput.maxLength).toBe(2000);
    fireEvent.change(notesInput, { target: { value: 'Double-check archive ref' } });

    // Step 1 -> Step 2 (Analysis) -> Step 3 (Verdict)
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    // Safe link is clickable; javascript: link is NOT rendered as an anchor.
    expect(screen.getByRole('link', { name: 'Trusted Paper' }).getAttribute('href')).toBe('https://example.org/paper');
    expect(screen.queryByRole('link', { name: /Malicious Link/i })).toBeNull();
    expect(screen.getByText(/Malicious Link/)).toBeTruthy();

    // Step 3 -> Step 4 (Export)
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    fireEvent.click(screen.getByRole('button', { name: /Export JSON/i }));
    expect(jsonSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: first.id,
        metadata: {
          provider: 'anthropic',
          model: 'claude-3-5-sonnet',
          notes: 'Double-check archive ref',
        },
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /Export Markdown/i }));
    expect(mdSpy).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('button', { name: /Save to My Analyses/i }));
    await waitFor(() =>
      expect(mockSaveAnalysis).toHaveBeenCalledWith(
        expect.objectContaining({
          title: first.title,
          notes: 'Double-check archive ref',
        }),
      ),
    );

    // User can navigate back from Step 4 to Verdict (never trapped).
    fireEvent.click(screen.getByRole('button', { name: /Back to Verdict/i }));
    expect(screen.getByText('Trusted Paper')).toBeTruthy();

    // Navigating back to Step 1 and editing notes invalidates savedId so updated notes can be saved.
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    fireEvent.change(screen.getByLabelText(/Researcher Notes/i), { target: { value: 'Updated note after review' } });
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    const saveBtn = screen.getByRole('button', { name: /Save to My Analyses/i }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);
  });

  it('discloses the deterministic engine and carries it into JSON, Markdown, and the saved record', async () => {
    const first = getStaticTheories('en')[0];
    const execution = {
      analysisId: 'local-assessment', actualEngine: 'deterministic-heuristic', requestedMode: 'heuristics-only',
      modelOrRuleVersion: 'evidence-claim-adv-v1', retrievalMode: 'curated-catalog', sourceIds: [first.id],
      cacheKey: 'internal-request-metadata',
    };
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      currentData: opts.skip ? undefined : { ...first, fullDescription: 'Local assessment', sources: [], execution },
    }));
    const json = vi.spyOn(reportUtils, 'downloadFactCheckReport').mockImplementation(() => {});
    const markdown = vi.spyOn(reportUtils, 'downloadFactCheckMarkdown').mockImplementation(() => {});
    await renderWizard();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('Deterministic catalog assessment')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('Deterministic catalog assessment')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    fireEvent.click(screen.getByRole('button', { name: /Export JSON/i }));
    const exported = json.mock.lastCall?.[0];
    expect(exported?.metadata).toMatchObject({ actualEngine: 'deterministic-heuristic', executionMode: 'heuristics-only' });
    expect(exported?.metadata).not.toHaveProperty('cacheKey');
    fireEvent.click(screen.getByRole('button', { name: /Export Markdown/i }));
    const markdownReport = markdown.mock.lastCall?.[0];
    if (!markdownReport) throw new Error('Expected an exported Markdown report');
    expect(reportUtils.formatFactCheckMarkdown(markdownReport)).toContain('**Execution Engine:** deterministic-heuristic');
    fireEvent.click(screen.getByRole('button', { name: /Save to My Analyses/i }));
    await waitFor(() => expect(mockSaveAnalysis).toHaveBeenCalledWith(expect.objectContaining({ execution })));
  });

  it('trims leading/trailing whitespace in search and blocks Next while refetching stale data', async () => {
    const first = getStaticTheories('en')[0];
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      data: { id: 'stale-other-theory', fullDescription: 'Stale' },
      currentData: undefined,
      isLoading: false,
      isFetching: !opts.skip,
      error: undefined,
      refetch: vi.fn(),
    }));

    await renderWizard();
    fireEvent.change(screen.getByLabelText(/Search theories/i), { target: { value: `  ${first.title}  ` } });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    // While isFetching is true and currentData is undefined, Next must be disabled (stale data blocked).
    expect((screen.getByRole('button', { name: /Next/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('never leaks theory A stale data when switching to theory B and theory B fails (A-02)', async () => {
    const [theoryA, theoryB] = getStaticTheories('en');
    const analysisA = {
      id: theoryA.id,
      fullDescription: 'EXCLUSIVE_THEORY_A_SUMMARY',
      originStory: 'Theory A origin.',
      claims: ['Theory A claim'],
      debunking: 'Theory A debunking.',
      scientificConsensus: 'Theory A consensus.',
      sources: [],
    };
    let lastSuccessfulData: typeof analysisA | undefined;

    mockUseAnalyzeTheoryQuery.mockImplementation(
      (arg: { theory?: { id: string } }, opts: { skip: boolean }) => {
        if (opts.skip) {
          return {
            data: lastSuccessfulData,
            currentData: undefined,
            isLoading: false,
            isFetching: false,
            error: undefined,
            refetch: vi.fn(),
          };
        }
        if (arg.theory?.id === theoryA.id) {
          lastSuccessfulData = analysisA;
          return {
            data: analysisA,
            currentData: analysisA,
            isLoading: false,
            isFetching: false,
            error: undefined,
            refetch: vi.fn(),
          };
        }
        // RTK Query retains `data` from theory A while `currentData` is undefined on theory B error.
        return {
          data: lastSuccessfulData,
          currentData: undefined,
          isLoading: false,
          isFetching: false,
          error: { message: 'Provider timeout on theory B' },
          refetch: vi.fn(),
        };
      },
    );

    await renderWizard();

    // Analyze theory A -> succeeds.
    fireEvent.click(screen.getByRole('button', { name: new RegExp(theoryA.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('EXCLUSIVE_THEORY_A_SUMMARY')).toBeTruthy();

    // Go back, select theory B, trigger analysis -> B fails while RTK Query still exposes A in `data`.
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(theoryB.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByText('EXCLUSIVE_THEORY_A_SUMMARY')).toBeNull();
    expect((screen.getByRole('button', { name: /Next/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('uses only theory B currentData and matches report subject when theory A is cached (A-02)', async () => {
    const [theoryA, theoryB] = getStaticTheories('en');
    const jsonSpy = vi.spyOn(reportUtils, 'downloadFactCheckReport').mockImplementation(() => {});
    const mdSpy = vi.spyOn(reportUtils, 'downloadFactCheckMarkdown').mockImplementation(() => {});

    const analysisA = {
      id: theoryA.id,
      fullDescription: 'STALE_THEORY_A_TEXT',
      originStory: 'Origin A.',
      claims: ['Claim A'],
      debunking: 'Debunk A.',
      scientificConsensus: 'Consensus A.',
      sources: [],
    };
    const analysisB = {
      id: theoryB.id,
      fullDescription: 'FRESH_THEORY_B_TEXT',
      originStory: 'Origin B.',
      claims: ['Claim B'],
      debunking: 'Debunk B.',
      scientificConsensus: 'Consensus B.',
      sources: [],
    };

    mockUseAnalyzeTheoryQuery.mockImplementation(
      (arg: { theory?: { id: string } }, opts: { skip: boolean }) => {
        if (opts.skip) {
          return {
            data: analysisA,
            currentData: undefined,
            isLoading: false,
            isFetching: false,
            error: undefined,
            refetch: vi.fn(),
          };
        }
        if (arg.theory?.id === theoryB.id) {
          return {
            data: analysisB,
            currentData: analysisB,
            isLoading: false,
            isFetching: false,
            error: undefined,
            refetch: vi.fn(),
          };
        }
        return {
          data: analysisA,
          currentData: analysisA,
          isLoading: false,
          isFetching: false,
          error: undefined,
          refetch: vi.fn(),
        };
      },
    );

    await renderWizard();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(theoryB.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText('FRESH_THEORY_B_TEXT')).toBeTruthy();
    expect(screen.queryByText('STALE_THEORY_A_TEXT')).toBeNull();

    // Step 2 -> Step 3 (Verdict) -> Step 4 (Export)
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.queryByText('STALE_THEORY_A_TEXT')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    fireEvent.click(screen.getByRole('button', { name: /Export JSON/i }));
    fireEvent.click(screen.getByRole('button', { name: /Export Markdown/i }));

    const expectedSubject = expect.objectContaining({
      id: theoryB.id,
      title: theoryB.title,
      summary: 'FRESH_THEORY_B_TEXT',
    });
    expect(jsonSpy).toHaveBeenCalledWith(expectedSubject);
    expect(mdSpy).toHaveBeenCalledWith(expectedSubject);
  });

  it('rejects a mismatched currentData payload whose id does not match selectedTheory (A-02)', async () => {
    const [theoryA, theoryB] = getStaticTheories('en');
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      data: { id: theoryA.id, fullDescription: 'WRONG_THEORY_PAYLOAD', originStory: '', claims: [], debunking: '', scientificConsensus: '', sources: [] },
      currentData: opts.skip
        ? undefined
        : { id: theoryA.id, fullDescription: 'WRONG_THEORY_PAYLOAD', originStory: '', claims: [], debunking: '', scientificConsensus: '', sources: [] },
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: vi.fn(),
    }));

    await renderWizard();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(theoryB.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    expect(screen.queryByText('WRONG_THEORY_PAYLOAD')).toBeNull();
    expect((screen.getByRole('button', { name: /Next/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('ignores stale queryResult.data when currentData is undefined even if error and isFetching are false (A-02)', async () => {
    const [theoryA, theoryB] = getStaticTheories('en');
    mockUseAnalyzeTheoryQuery.mockImplementation(() => ({
      data: {
        id: theoryA.id,
        fullDescription: 'STALE_DATA_ONLY_SUMMARY',
        originStory: '',
        claims: [],
        debunking: '',
        scientificConsensus: '',
        sources: [],
      },
      currentData: undefined,
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: vi.fn(),
    }));

    await renderWizard();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(theoryB.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    expect(screen.queryByText('STALE_DATA_ONLY_SUMMARY')).toBeNull();
    expect((screen.getByRole('button', { name: /Next/i }) as HTMLButtonElement).disabled).toBe(true);
  });
});
