import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { NarrationBar } from '@/components/theory/NarrationBar';
import { assessedClaimsOf, documentedHarmOf } from '@/data/assessments';
import { THEORIES_DE, THEORIES_EN } from '@/data/index';
import { CATALOG_REFERENCES } from '@/data/references';
import { stopAllAudio } from '@/services/audioOwnership';
import type { SpeechSynthesisAdapter, SpeechVoiceInfo, UtteranceHandle } from '@/services/speechNarrationService';
import { Provider } from 'react-redux';
import { store } from '@/store/store';

function createMockSpeech(voices: readonly SpeechVoiceInfo[]) {
  const spoken: UtteranceHandle[] = [];
  const adapter: SpeechSynthesisAdapter = {
    isSupported: true,
    getVoices: () => voices,
    onVoicesChanged: () => () => undefined,
    createUtterance: (text) => ({
      text,
      lang: '',
      rate: 1,
      voice: null,
      onstart: null,
      onend: null,
      onerror: null,
    }),
    speak: (utterance) => spoken.push(utterance),
    pause: vi.fn(),
    resume: vi.fn(),
    cancel: vi.fn(),
    now: () => 50,
  };
  return { adapter, spoken };
}

afterEach(() => {
  stopAllAudio();
});

describe('NarrationBar (#619)', () => {
  it('reads an owner-approved entry in German, repeats a section, jumps to evidence, and never triggers network calls', async () => {
    await i18n.changeLanguage('de');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const theory = THEORIES_DE.find((entry) => entry.id === 't16')!;
    const mock = createMockSpeech([
      { voiceURI: 'local-de', name: 'Anna Lokal', lang: 'de-DE', localService: true },
    ]);

    const scrollSpy = vi.fn();
    const target = document.createElement('div');
    target.id = 'claim-t16-c1';
    target.tabIndex = -1;
    target.scrollIntoView = scrollSpy;
    document.body.appendChild(target);

    try {
      render(
        <Provider store={store}>
          <SettingsProvider>
            <I18nextProvider i18n={i18n}>
              <NarrationBar
                theory={theory}
                language="de"
                references={CATALOG_REFERENCES.t16}
                assessedClaims={assessedClaimsOf(theory)}
                documentedHarm={documentedHarmOf(theory)}
                speechAdapter={mock.adapter}
              />
            </I18nextProvider>
          </SettingsProvider>
        </Provider>,
      );

      fireEvent.click(screen.getByRole('button', { name: /Vorlesen/i }));
      await waitFor(() => expect(mock.spoken.length).toBeGreaterThan(0));
      expect(screen.getByRole('status')).toHaveTextContent(/Abschnitt 1 von/i);

      // Next section -> Core claim 1 -> Repeat -> Jump to matching evidence
      fireEvent.click(screen.getByRole('button', { name: /Nächster Abschnitt/i }));
      expect(screen.getByRole('status')).toHaveTextContent(/Kernbehauptung 1/i);

      fireEvent.click(screen.getByRole('button', { name: /Abschnitt wiederholen/i }));
      expect(mock.spoken).toHaveLength(3);

      fireEvent.click(screen.getByRole('button', { name: /Zum Beleg springen/i }));
      expect(scrollSpy).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(target);

      // Stop playback cleanly
      fireEvent.click(screen.getByRole('button', { name: /Stopp/i }));
      expect(screen.getByRole('button', { name: /Vorlesen/i })).toBeInTheDocument();
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      target.remove();
      fetchSpy.mockRestore();
    }
  });

  it('reports an honest unavailable status in English when speech synthesis is not supported', async () => {
    await i18n.changeLanguage('en');
    const theory = THEORIES_EN.find((entry) => entry.id === 't79')!;
    const unsupported: SpeechSynthesisAdapter = {
      isSupported: false,
      getVoices: () => [],
      onVoicesChanged: () => () => undefined,
      createUtterance: () => { throw new Error('unsupported'); },
      speak: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      cancel: vi.fn(),
      now: () => 0,
    };

    render(
      <Provider store={store}>
        <SettingsProvider>
          <I18nextProvider i18n={i18n}>
            <NarrationBar
              theory={theory}
              language="en"
              references={CATALOG_REFERENCES.t79}
              assessedClaims={assessedClaimsOf(theory)}
              documentedHarm={documentedHarmOf(theory)}
              speechAdapter={unsupported}
            />
          </I18nextProvider>
        </SettingsProvider>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Read aloud/i }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/Speech synthesis is unavailable/i);
    });
  });
});
