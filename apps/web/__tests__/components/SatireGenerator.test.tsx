/** The Generator runs from keyboard and touch, says what it waits for, shows failures, keeps its format (#371, #372, #373). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import i18n from '@/i18n/init';
import { SatireGenerator } from '@/components/SatireGenerator';
import {
  DEFAULT_SATIRE_SUBJECT,
  SATIRE_ARCHETYPE_IDS,
  SATIRE_SUBJECT_META,
} from '@/utils/satireCatalog';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ToastProvider } from '@/contexts/ToastContext';
import en from '@/locales/en/satire.json';
import de from '@/locales/de/satire.json';
import enCommon from '@/locales/en/common.json';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import type { StoredSatire } from '@/types';
import satireReducer, { type SatireState } from '@/store/slices/satireSlice';
import settingsReducer, { setLanguage } from '@/store/slices/settingsSlice';
import uiReducer from '@/store/slices/uiSlice';

const generate = vi.hoisted(() => vi.fn());
const saveSatire = vi.hoisted(() => vi.fn());
const getAll = vi.hoisted(() => vi.fn());
vi.mock('@/services/aiOrchestrationService', () => ({ generateSatireRouted: generate, aiConfigFromSettings: () => ({ provider: 'gemini' }) }));
vi.mock('@/services/dbService', () => ({ dbService: { saveSatire, getAll } }));

async function show(preloadedSatire?: Partial<SatireState>, language: 'en' | 'de' = 'en') {
  const store = configureStore({
    reducer: { settings: settingsReducer, satire: satireReducer, ui: uiReducer },
    ...(preloadedSatire
      ? {
          preloadedState: {
            satire: {
              data: null,
              status: 'idle' as const,
              error: null,
              requestId: null,
              format: null,
              params: null,
              generation: 0,
              ...preloadedSatire,
            },
          },
        }
      : {}),
  });
  store.dispatch(setLanguage(language));
  render(
    <Provider store={store}>
      <LanguageProvider>
        <ToastProvider>
          <MemoryRouter><SatireGenerator /></MemoryRouter>
        </ToastProvider>
      </LanguageProvider>
    </Provider>,
  );
  // The check for a stored key.
  await act(async () => {});
  return store;
}
const fabricate = () => screen.getByRole('button', { name: en.ui.initiateFabrication });
const format = (name: string) => screen.getByRole('button', { name });
const subjectRegion = () => screen.getByRole('region', { name: en.params.subject });
const archetypeRegion = () => screen.getByRole('region', { name: en.params.archetype });
const subjectBtn = (label: string) => within(subjectRegion()).getByRole('button', { name: new RegExp(label) });
const archetypeBtn = (label: string) => within(archetypeRegion()).getByRole('button', { name: new RegExp(label) });

beforeEach(async () => {
  vi.spyOn(secureApiKeyService, 'hasProviderKey').mockResolvedValue(true);
  await i18n.changeLanguage('en');
  generate.mockReset();
  saveSatire.mockReset().mockResolvedValue(undefined);
  getAll.mockReset().mockResolvedValue([]);
});
afterEach(cleanup);

describe('Generator', () => {
  it('runs without any pointer movement, once at a time, and names the provider it waits for', async () => {
    let answer: (value: { title: string; content: string }) => void = () => undefined;
    generate.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    await show();
    expect(fabricate()).toBeEnabled();
    fireEvent.click(fabricate());
    expect(await screen.findByText(/Waiting for the answer of Google Gemini/)).toBeInTheDocument();
    expect(fabricate()).toBeDisabled();
    fireEvent.click(fabricate());
    expect(generate).toHaveBeenCalledTimes(1);
    await act(async () => answer({ title: 'Orbital Footnotes', content: 'A leaked memo.' }));
    expect(await screen.findByText(en.ui.fabricationComplete)).toBeInTheDocument();
    expect(screen.getByText(en.ui.providerOrigin)).toBeInTheDocument();
  });

  it.each(['Provider API error 500: internal details', 'PERMISSION_DENIED: internal details', 'PROVIDER_ERROR: internal details'])('does not show what a provider wrote: %s', async (message) => {
    generate.mockRejectedValueOnce(new Error(message));
    await show();
    fireEvent.click(fabricate());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(en.ui.failed);
    expect(alert).not.toHaveTextContent('internal details');
    expect(alert).not.toHaveTextContent(message.split(':')[0]);
  });

  it('explains a used-up quota in words', async () => {
    generate.mockRejectedValueOnce(new Error('PROVIDER_QUOTA: 429'));
    await show();
    fireEvent.click(fabricate());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('quota of your API key');
    expect(alert).not.toHaveTextContent('PROVIDER_QUOTA');
  });

  it('shows a failure with its reason and a way to try again', async () => {
    generate.mockRejectedValueOnce(new Error('MISSING_GEMINI_API_KEY'));
    await show();
    fireEvent.click(fabricate());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(en.ui.failed);
    expect(alert).toHaveTextContent('No Gemini API key is stored.');
    expect(alert).not.toHaveTextContent('MISSING_GEMINI_API_KEY');
    generate.mockResolvedValueOnce({ title: 'Second Try', content: 'Body' });
    fireEvent.click(screen.getByRole('button', { name: en.ui.retry }));
    expect(await screen.findByText(en.ui.fabricationComplete)).toBeInTheDocument();
  });

  it('previews the chosen artifact with the chosen subject before anything is fabricated', async () => {
    await show();
    expect(screen.getByText('TOP SECRET')).toBeInTheDocument();
    fireEvent.click(subjectBtn(en.subjects.SYNTHETIC_INDEX.label));
    fireEvent.click(format(en.formats.article));
    expect(screen.getByText('The Daily Truth')).toBeInTheDocument();
    expect(screen.getAllByText(en.subjects.SYNTHETIC_INDEX.label).length).toBeGreaterThan(1);
    fireEvent.click(format(en.formats.forum));
    expect(screen.getByText(`> ${en.subjects.SYNTHETIC_INDEX.label}`)).toBeInTheDocument();
    expect(screen.queryByText('The Daily Truth')).toBeNull();
  });

  it('reads out the fabrication order: exactly the four choices of the deck', async () => {
    await show();
    fireEvent.click(archetypeBtn(en.archetypes.COSMIC.label));
    fireEvent.click(format(en.formats.forum));
    const order = screen.getByText(en.ui.workOrder).parentElement as HTMLElement;
    const rows = within(order).getAllByRole('definition').map((value) => value.textContent);
    expect(rows).toEqual([en.subjects[DEFAULT_SATIRE_SUBJECT].label, en.archetypes.COSMIC.label, '75%', en.formats.forum]);
  });

  it('shows every mature fictional subject, supports domain filtering, exposes all eight archetypes, and applies compatible examples', async () => {
    await show();
    for (const { id } of SATIRE_SUBJECT_META) {
      expect(subjectBtn(en.subjects[id].label)).toBeVisible();
    }
    expect(subjectBtn(en.subjects[DEFAULT_SATIRE_SUBJECT].label)).toHaveAttribute('aria-pressed', 'true');

    // Filter to a single thematic domain
    fireEvent.click(within(subjectRegion()).getByRole('button', { name: en.subjectGroups.ARCHAEOLOGY }));
    expect(subjectBtn(en.subjects.STRATIGRAPHY.label)).toBeVisible();
    expect(within(subjectRegion()).queryByRole('button', { name: new RegExp(en.subjects.ORBITAL_ARCHIVE.label) })).toBeNull();
    fireEvent.click(within(subjectRegion()).getByRole('button', { name: en.ui.allGroups }));

    for (const id of SATIRE_ARCHETYPE_IDS) {
      expect(archetypeBtn(en.archetypes[id].label)).toBeVisible();
    }

    // Selecting ANCIENT exposes compatible fictional example premises and clicking one updates the active target
    fireEvent.click(archetypeBtn(en.archetypes.ANCIENT.label));
    fireEvent.click(within(archetypeRegion()).getByRole('button', { name: en.subjects.PALIMPSEST.label }));
    expect(subjectBtn(en.subjects.PALIMPSEST.label)).toHaveAttribute('aria-pressed', 'true');
  });

  it('saves the immutable parameters from generation time even after all controls change', async () => {
    generate.mockResolvedValue({ title: 'Archive Drift Thread', content: 'Body' });
    await show();
    fireEvent.click(subjectBtn(en.subjects.SYNTHETIC_INDEX.label));
    fireEvent.click(archetypeBtn(en.archetypes.EPISTEMIC.label));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '91' } });
    fireEvent.click(format(en.formats.forum));
    fireEvent.click(fabricate());
    await screen.findByText(en.ui.fabricationComplete);
    expect(screen.getByText('TruthSeeker_99')).toBeInTheDocument();

    // Change every control after generation; neither rendered format nor saved metadata may drift.
    fireEvent.click(subjectBtn(en.subjects.CHRONOLOGY_GAP.label));
    fireEvent.click(archetypeBtn(en.archetypes.GOV.label));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '12' } });
    fireEvent.click(format(en.formats.article));
    expect(format(en.formats.article)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('THE DAILY TRUTH')).toBeNull();
    expect(screen.getByText('TruthSeeker_99')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: en.saveVault }));
    expect(await screen.findByText(en.ui.saved)).toBeInTheDocument();
    expect(saveSatire).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Archive Drift Thread',
      params: { subject: 'SYNTHETIC_INDEX', archetype: 'EPISTEMIC', paranoia: 91, format: 'FORUM', origin: 'provider' },
    }));
  });

  it('renders rehydrated legacy and current results in their persisted format after reload', async () => {
    await show({
      data: { title: 'Tabloid Headline', content: 'Front page copy.' },
      format: 'ARTICLE',
      params: { subject: 'CLOUDS', archetype: 'ANCIENT', paranoia: 42, format: 'ARTICLE' },
    });
    expect(screen.getByText('THE DAILY TRUTH')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: en.saveVault }));
    expect(await screen.findByText(en.ui.saved)).toBeInTheDocument();
    expect(saveSatire).toHaveBeenCalledWith(expect.objectContaining({
      params: { subject: 'CLOUDS', archetype: 'ANCIENT', paranoia: 42, format: 'ARTICLE' },
    }));

    cleanup();
    await show({
      data: { title: 'Forum Thread', content: 'Late night post.' },
      format: 'FORUM',
      params: { subject: 'OFFICE', archetype: 'GOV', paranoia: 64, format: 'FORUM' },
    });
    expect(screen.getByText('TruthSeeker_99')).toBeInTheDocument();
  });

  it('exposes failed regeneration above retained previous output and distinguishes it from success', async () => {
    generate.mockResolvedValueOnce({ title: 'First Artifact', content: 'Original text.' });
    await show();
    fireEvent.click(fabricate());
    await screen.findByText(en.ui.fabricationComplete);

    // Change controls and fail regeneration
    fireEvent.click(subjectBtn(en.subjects.LAB_NOTEBOOK.label));
    fireEvent.click(format(en.formats.article));
    generate.mockRejectedValueOnce(new Error('PROVIDER_TIMEOUT'));
    fireEvent.click(fabricate());

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(en.ui.failed);
    expect(alert).toHaveTextContent('PROVIDER_TIMEOUT');
    expect(screen.getByText(en.ui.retainedPrevious)).toBeInTheDocument();
    expect(screen.queryByText(en.ui.fabricationComplete)).toBeNull();

    // Saving the retained artifact still saves the first artifact's snapshot
    fireEvent.click(screen.getByRole('button', { name: en.saveVault }));
    expect(await screen.findByText(en.ui.saved)).toBeInTheDocument();
    expect(saveSatire).toHaveBeenCalledWith(expect.objectContaining({
      title: 'First Artifact',
      params: { subject: DEFAULT_SATIRE_SUBJECT, archetype: 'CYBER', paranoia: 75, format: 'LEAK', origin: 'provider' },
    }));

    // Retrying succeeds and restores the complete state with the new format
    generate.mockResolvedValueOnce({ title: 'Recovered Article', content: 'Fresh ink.' });
    fireEvent.click(screen.getByRole('button', { name: en.ui.retry }));
    expect(await screen.findByText(en.ui.fabricationComplete)).toBeInTheDocument();
    expect(screen.queryByText(en.ui.failed)).toBeNull();
    expect(screen.queryByText(en.ui.retainedPrevious)).toBeNull();
    expect(screen.getByText('THE DAILY TRUTH')).toBeInTheDocument();
  });

  it('cancels an in-flight generation and drops its stale completion', async () => {
    let settle: (value: { title: string; content: string }) => void = () => undefined;
    generate.mockReturnValueOnce(new Promise((resolve) => { settle = resolve; }));
    await show();
    fireEvent.click(fabricate());
    expect(await screen.findByText(/Waiting for the answer/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: enCommon.cancel }));
    expect(screen.queryByText(/Waiting for the answer/)).toBeNull();
    expect(fabricate()).toBeEnabled();

    await act(async () => settle({ title: 'Stale Ghost', content: 'Should never render.' }));
    expect(screen.queryByText(en.ui.fabricationComplete)).toBeNull();
    expect(screen.getByText(en.ui.outputBufferEmpty)).toBeInTheDocument();
  });

  it('restarts the printed reveal for each new fabrication without pressing Reset, but not on failed regeneration', async () => {
    generate.mockResolvedValueOnce({ title: 'First Print', content: 'Sheet one.' });
    await show();
    fireEvent.click(fabricate());
    await screen.findByText(en.ui.fabricationComplete);
    const firstReveal = document.querySelector('.animate-print');
    expect(firstReveal).not.toBeNull();

    // Failed regeneration keeps the same DOM node (does not falsely replay print animation)
    generate.mockRejectedValueOnce(new Error('PAPER_JAM'));
    fireEvent.click(fabricate());
    await screen.findByRole('alert');
    expect(document.querySelector('.animate-print')).toBe(firstReveal);

    // Subsequent successful fabrication mounts a fresh .animate-print wrapper to restart the CSS reveal
    generate.mockResolvedValueOnce({ title: 'Second Print', content: 'Sheet two.' });
    fireEvent.click(fabricate());
    await screen.findByText(en.ui.fabricationComplete);
    const secondReveal = document.querySelector('.animate-print');
    expect(secondReveal).not.toBeNull();
    expect(secondReveal).not.toBe(firstReveal);
  });

  it('previews and renders the fourth BROADCAST genre offline with separated text signals and references', async () => {
    await show();
    fireEvent.click(format(en.formats.broadcast));
    expect(screen.getByText('108.4 MHz')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: en.ui.loadSpecimen }));
    expect(generate).not.toHaveBeenCalled();
    expect(screen.getByText(en.broadcast.station)).toBeInTheDocument();
    expect(screen.getByText(en.broadcast.onAir)).toBeInTheDocument();
    expect(screen.getByText(en.ui.specimenOrigin)).toBeInTheDocument();
    expect(screen.queryByText(en.ui.fabricationComplete)).toBeNull();
    expect(screen.getByText(en.literacy.heading)).toBeInTheDocument();
    expect(screen.getByText(en.literacy.formats.broadcast.title)).toBeInTheDocument();
    expect(screen.getByText(en.literacy.archetypes.COSMIC.title)).toBeInTheDocument();
    expect(screen.getByText(en.literacy.textSignals.heading)).toBeInTheDocument();
    expect(screen.getByText(en.literacy.textSignals.items.TRANSCRIPT_DIALOGUE.label)).toBeInTheDocument();
    expect(screen.getByText(en.literacy.references.heading)).toBeInTheDocument();
  });

  it('toggles the deterministic rhetorical mechanics breakdown and omits aria-controls when collapsed', async () => {
    await show();
    fireEvent.click(format(en.formats.leak));
    fireEvent.click(screen.getByRole('button', { name: en.ui.loadSpecimen }));

    const toggle = screen.getByRole('button', { name: en.literacy.heading });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', 'rhetoric-breakdown-panel');
    expect(screen.getByText(en.literacy.formats.leak.title)).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).not.toHaveAttribute('aria-controls');
    expect(screen.queryByText(en.literacy.formats.leak.title)).toBeNull();
  });

  it('omits archetype and distortion explanations when legacy rehydrated params are null', async () => {
    await show({
      data: { title: 'Legacy Artifact', content: 'Migrated from v1.' },
      format: 'LEAK',
      params: null,
    });
    expect(screen.getByText(en.literacy.formats.leak.title)).toBeInTheDocument();
    expect(screen.queryByText(en.literacy.archetypes.CYBER.title)).toBeNull();
    expect(screen.queryByText(en.literacy.tiers.mid.title)).toBeNull();
  });

  it('wraps copied Generator text in a fictional satire watermark', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    await show();
    fireEvent.click(format(en.formats.leak));
    fireEvent.click(screen.getByRole('button', { name: en.ui.loadSpecimen }));

    fireEvent.click(screen.getByRole('button', { name: en.copy }));
    expect(await screen.findByText(en.copied)).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledTimes(1);
    const copiedText = writeText.mock.calls[0][0] as string;
    expect(copiedText).toContain(en.export.banner);
    expect(copiedText).toContain(en.export.footer);
  });

  it('exports a watermarked .txt file for the displayed artifact', async () => {
    let exportedBlob: Blob | null = null;
    let downloadedFilename = '';
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockImplementation((obj) => {
      exportedBlob = obj as Blob;
      return 'blob:mock-satire';
    });
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloadedFilename = this.download;
    });

    try {
      await show();
      fireEvent.click(format(en.formats.leak));
      fireEvent.click(screen.getByRole('button', { name: en.ui.loadSpecimen }));

      fireEvent.click(screen.getByRole('button', { name: en.ui.exportTxt }));
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(anchorClick).toHaveBeenCalledTimes(1);
      expect(downloadedFilename).toBe('disinfodesk-satire-leak.txt');
      expect(exportedBlob).toBeInstanceOf(Blob);
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(exportedBlob!);
      });
      expect(text).toContain(en.export.banner);
      expect(text).toContain(en.export.footer);
      expect(text).toContain(en.specimens.LEAK.title);
      expect(text).toContain(en.specimens.LEAK.content);
      expect(await screen.findByText(en.ui.exported)).toBeInTheDocument();
    } finally {
      createObjectURL.mockRestore();
      revokeObjectURL.mockRestore();
      anchorClick.mockRestore();
    }
  });

  it.each([
    ['de', de],
    ['en', en],
  ] as const)('exposes the 8-specimen offline gallery, archetype-aware loading, 44px filter chips, and Vault reopen including legacy CATS records (%s) (#371, #372)', async (language, texts) => {
    const legacyRecord: StoredSatire = {
      id: 'satire-legacy-cats',
      title: 'Operation Feline Telemetry',
      content: 'Legacy fictional record saved from an earlier build.',
      timestamp: 1_700_000_000_000,
      params: { subject: 'CATS', archetype: 'CYBER', paranoia: 75 },
      fictional: true,
    };
    const storedRecords: StoredSatire[] = [legacyRecord];
    getAll.mockImplementation(async () => [...storedRecords]);
    saveSatire.mockImplementation(async (entry: StoredSatire) => {
      storedRecords.push(entry);
    });

    await i18n.changeLanguage(language);
    const store = await show(undefined, language);

    // Domain filter chips expose 44px touch targets
    const allDomainsBtn = screen.getByRole('button', { name: texts.ui.allGroups });
    expect(allDomainsBtn.className).toContain('min-h-11');

    // Open Curated Specimen Gallery, filter by ARTICLE, and load ARTICLE_ANCIENT without network calls
    const galleryToggle = screen.getByRole('button', {
      name: (name) => name.includes(texts.ui.specimenGallery),
    });
    expect(galleryToggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(galleryToggle);
    expect(galleryToggle).toHaveAttribute('aria-expanded', 'true');

    const galleryRegion = document.getElementById('satire-specimen-gallery-panel') as HTMLElement;
    fireEvent.click(within(galleryRegion).getByRole('button', { name: texts.formats.article }));
    const ancientCard = within(galleryRegion).getByRole('button', {
      name: (name) => name.includes(texts.specimens.gallery.ARTICLE_ANCIENT.title),
    });
    fireEvent.click(ancientCard);

    expect(generate).not.toHaveBeenCalled();
    expect(screen.getByText(texts.ui.specimenOrigin)).toBeInTheDocument();
    expect(screen.getByText(texts.literacy.archetypes.ANCIENT.title)).toBeInTheDocument();
    const printReveal = document.querySelector('.animate-print');
    expect(printReveal?.className).toContain('motion-reduce:animate-none');

    // Save to Vault and verify Vault shelf lists both the new record and the legacy CATS record
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: texts.saveVault }));
    });
    const vaultToggle = screen.getByRole('button', {
      name: (name) => name.includes(texts.ui.vaultArchive),
    });
    fireEvent.click(vaultToggle);
    const vaultPanel = document.getElementById('satire-vault-archive-panel') as HTMLElement;
    expect(await within(vaultPanel).findByText(texts.legacySubjects.CATS)).toBeInTheDocument();

    // Reopen legacy CATS record back into ArtifactDocument + RhetoricBreakdown
    const legacyRow = within(vaultPanel).getByText(legacyRecord.title).closest('li') as HTMLElement;
    fireEvent.click(within(legacyRow).getByRole('button', { name: texts.ui.reopenFromVault }));
    expect(store.getState().satire.data).toEqual({
      title: legacyRecord.title,
      content: legacyRecord.content,
    });
    expect(store.getState().satire.format).toBe('LEAK');
    expect(screen.getByText(texts.literacy.formats.leak.title)).toBeInTheDocument();
    expect(screen.getByText(texts.literacy.archetypes.CYBER.title)).toBeInTheDocument();
  });

  it('paginates >12 saved records, preserves null params and syncs deck format on legacy reopen, and prevents initial-load/save races (#371, #372)', async () => {
    const olderRecords: StoredSatire[] = Array.from({ length: 14 }, (_, idx) => ({
      id: `saved-${String(idx + 1).padStart(2, '0')}`,
      title: idx === 0 ? 'Oldest Legacy Paramless Record' : `Saved Satire #${String(idx + 1).padStart(2, '0')}`,
      content: `Saved body ${idx + 1}`,
      timestamp: 1_700_000_000_000 + idx * 1000,
      ...(idx === 0 ? {} : { params: { subject: 'ORBITAL_ARCHIVE', archetype: 'GOV', paranoia: 76, format: 'LEAK', origin: 'specimen' as const } }),
      fictional: true,
    }));

    // Hold initial getAll open until after a save completes to prove no race drops the newly saved record
    let resolveInitialGetAll: (records: StoredSatire[]) => void = () => undefined;
    getAll.mockImplementationOnce(() => new Promise<StoredSatire[]>((resolve) => {
      resolveInitialGetAll = resolve;
    }));
    saveSatire.mockResolvedValue(undefined);

    const store = await show();
    // Verify ArtifactStage idle animations include motion-reduce guards
    expect(document.querySelector('.animate-float')?.className).toContain('motion-reduce:animate-none');

    // Switch deck format to BROADCAST, load specimen, and save before initial getAll settles
    fireEvent.click(format(en.formats.broadcast));
    fireEvent.click(screen.getByRole('button', { name: en.ui.loadSpecimen }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: en.saveVault }));
    });
    // Saving prepends directly without triggering a second full Vault getAll decryption
    expect(getAll).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveInitialGetAll(olderRecords);
    });

    const vaultToggle = screen.getByRole('button', {
      name: (name) => name.includes(en.ui.vaultArchive),
    });
    fireEvent.click(vaultToggle);
    const vaultPanel = document.getElementById('satire-vault-archive-panel') as HTMLElement;

    // 15 total (14 loaded + 1 newly saved): initially bounded to 12 with Show more control
    expect(within(vaultPanel).getAllByRole('listitem')).toHaveLength(12);
    expect(within(vaultPanel).getByText(en.specimens.BROADCAST.title)).toBeInTheDocument();
    expect(within(vaultPanel).queryByText('Oldest Legacy Paramless Record')).toBeNull();

    const showMoreBtn = within(vaultPanel).getByRole('button', { name: /Show more saved \(3 remaining\)/ });
    fireEvent.click(showMoreBtn);
    expect(within(vaultPanel).getAllByRole('listitem')).toHaveLength(15);

    // Reopening the oldest legacy record with omitted params must NOT fabricate CYBER/50 and must sync deck format to LEAK
    const oldestRow = within(vaultPanel).getByText('Oldest Legacy Paramless Record').closest('li') as HTMLElement;
    fireEvent.click(within(oldestRow).getByRole('button', { name: en.ui.reopenFromVault }));

    expect(store.getState().satire.format).toBe('LEAK');
    expect(store.getState().satire.params).toBeNull();
    expect(screen.getByText(en.literacy.formats.leak.title)).toBeInTheDocument();
    expect(screen.queryByText(en.literacy.archetypes.CYBER.title)).toBeNull();
    expect(screen.queryByText(en.literacy.archetypes.BIO.title)).toBeNull();
    expect(format(en.formats.leak)).toHaveAttribute('aria-pressed', 'true');
    expect(format(en.formats.broadcast)).toHaveAttribute('aria-pressed', 'false');

    // Saving a reopened paramless legacy artifact must preserve omitted params rather than inventing BIO/deck controls
    saveSatire.mockClear();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: en.saveVault }));
    });
    expect(saveSatire).toHaveBeenCalledTimes(1);
    const resaved = saveSatire.mock.calls[0][0] as StoredSatire;
    expect(resaved.title).toBe('Oldest Legacy Paramless Record');
    expect(resaved.params).toBeUndefined();
    expect(resaved.fictional).toBe(true);

    // Reopening the newly saved copy after loading a BIO specimen still keeps params null without BIO metadata
    fireEvent.click(format(en.formats.broadcast));
    fireEvent.click(archetypeBtn(en.archetypes.BIO.label));
    fireEvent.click(screen.getByRole('button', { name: en.ui.loadSpecimen }));
    expect(store.getState().satire.params?.archetype).toBe('BIO');
    const resavedRow = within(vaultPanel).getAllByText('Oldest Legacy Paramless Record')[0].closest('li') as HTMLElement;
    fireEvent.click(within(resavedRow).getByRole('button', { name: en.ui.reopenFromVault }));
    expect(store.getState().satire.params).toBeNull();
    expect(store.getState().satire.format).toBe('LEAK');
    expect(screen.queryByText(en.literacy.archetypes.BIO.title)).toBeNull();
    expect(format(en.formats.leak)).toHaveAttribute('aria-pressed', 'true');
  });

  it('says that a key is missing, and loads an example instead', async () => {
    vi.mocked(secureApiKeyService.hasProviderKey).mockResolvedValue(false);
    const store = await show();
    expect(fabricate()).toBeDisabled();
    expect(screen.getByText('No AI provider is set up')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continue without AI' }));
    expect(store.getState().satire.data).not.toBeNull();
    expect(generate).not.toHaveBeenCalled();
  });
});
