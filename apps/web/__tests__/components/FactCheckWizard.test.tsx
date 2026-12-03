import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import { LanguageProvider } from '@/contexts/LanguageContext';
import i18n from '@/i18n/init';
import { FactCheckWizard } from '@/components/FactCheckWizard';
import { getStaticTheories } from '@/utils/theoryCatalog';
import * as reportUtils from '@/utils/factCheckReport';
import { clearFactCheckDraft, saveFactCheckDraft } from '@/utils/factCheckDraft';

const mockUseAnalyzeTheoryQuery = vi.fn();
const mockSaveAnalysis = vi.fn();

vi.mock('@/store/api/aiApi', () => ({
  useAnalyzeTheoryQuery: (...args: unknown[]) => mockUseAnalyzeTheoryQuery(...args),
}));

vi.mock('@/services/dbService', () => ({
  dbService: {
    saveAnalysis: (...args: unknown[]) => mockSaveAnalysis(...args),
  },
}));

const renderWizard = () => {
  const store = configureStore({ reducer: { settings: settingsReducer } });
  store.dispatch(setLanguage('en'));
  return render(
    <Provider store={store}>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/factcheck']}>
          <FactCheckWizard />
        </MemoryRouter>
      </LanguageProvider>
    </Provider>,
  );
};

describe('FactCheckWizard (#380)', () => {
  beforeEach(async () => {
    clearFactCheckDraft();
    mockSaveAnalysis.mockReset().mockResolvedValue(undefined);
    mockUseAnalyzeTheoryQuery.mockReset().mockReturnValue({
      data: undefined,
      isLoading: false,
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

  it('restores saved draft without automatically triggering an AI query', () => {
    const first = getStaticTheories('en')[0];
    saveFactCheckDraft({ theoryId: first.id, searchQuery: '', notes: 'Verify dates' });

    renderWizard();

    expect(screen.getByRole('status').textContent).toContain('Previous draft restored');
    expect((screen.getByLabelText(/Researcher Notes/i) as HTMLTextAreaElement).value).toBe('Verify dates');
    // Query must stay skipped on restore (no automatic billable AI call).
    const lastCall = mockUseAnalyzeTheoryQuery.mock.calls.at(-1);
    expect(lastCall?.[1]).toEqual({ skip: true });
  });

  it('resets analysisTriggered when switching theories after navigating back so no automatic AI call fires', () => {
    const theories = getStaticTheories('en');
    const refetch = vi.fn();
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      data: opts.skip ? undefined : {
        id: theories[0].id,
        fullDescription: 'Detailed analysis text.',
        originStory: 'Origin note.',
        claims: ['Claim A'],
        debunking: 'Counter-evidence.',
        scientificConsensus: 'Consensus text.',
        sources: [],
      },
      isLoading: false,
      error: undefined,
      refetch,
    }));

    renderWizard();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(theories[0].title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(mockUseAnalyzeTheoryQuery.mock.calls.at(-1)?.[1]).toEqual({ skip: false });

    // Go back to Step 1 and select a different theory -> must skip AI call until Next is clicked again.
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(theories[1].title, 'i') }));
    expect(mockUseAnalyzeTheoryQuery.mock.calls.at(-1)?.[1]).toEqual({ skip: true });
  });

  it('shows recovery actions when AI analysis fails and retries on explicit click', () => {
    const first = getStaticTheories('en')[0];
    const refetch = vi.fn();
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      data: undefined,
      isLoading: false,
      error: opts.skip ? undefined : { message: 'API key missing' },
      refetch,
    }));

    renderWizard();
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

    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      data: opts.skip ? undefined : {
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
      },
      isLoading: false,
      error: undefined,
      refetch: vi.fn(),
    }));

    renderWizard();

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

  it('trims leading/trailing whitespace in search and blocks Next while refetching stale data', () => {
    const first = getStaticTheories('en')[0];
    mockUseAnalyzeTheoryQuery.mockImplementation((_arg: unknown, opts: { skip: boolean }) => ({
      data: { id: 'stale-other-theory', fullDescription: 'Stale' },
      currentData: undefined,
      isLoading: false,
      isFetching: !opts.skip,
      error: undefined,
      refetch: vi.fn(),
    }));

    renderWizard();
    fireEvent.change(screen.getByLabelText(/Search theories/i), { target: { value: `  ${first.title}  ` } });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.title, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    // While isFetching is true and currentData is undefined, Next must be disabled (stale data blocked).
    expect((screen.getByRole('button', { name: /Next/i }) as HTMLButtonElement).disabled).toBe(true);
  });
});
