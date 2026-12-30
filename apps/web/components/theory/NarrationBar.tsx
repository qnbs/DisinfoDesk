import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../../contexts/SettingsContext';
import {
  createBrowserSpeechAdapter,
  createNarrationController,
  matchesLanguageVoice,
  waitForVoices,
  type NarrationController,
  type NarrationSnapshot,
  type SpeechSynthesisAdapter,
  type SpeechVoiceInfo,
  type VoiceLocality,
} from '../../services/speechNarrationService';
import type { DocumentedHarm, Language, Theory, TheoryClaim, TheorySource } from '../../types';
import { buildClaimNarrationSections, type NarrationSection } from '../../utils/claimNarration';
import { Button, CyberSelect, SectionPanel } from '../ui/Common';

export interface NarrationBarProps {
  readonly theory: Theory;
  readonly language: Language;
  readonly references: readonly TheorySource[];
  readonly assessedClaims?: readonly TheoryClaim[];
  readonly documentedHarm?: DocumentedHarm;
  /** Injectable test double for deterministic unit and component tests (#619). */
  readonly speechAdapter?: SpeechSynthesisAdapter;
}

function jumpToEvidenceElement(targetId: string): void {
  if (typeof document === 'undefined') return;
  const target = document.getElementById(targetId);
  if (!target) return;
  target.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  if (typeof target.focus === 'function') target.focus({ preventScroll: true });
}

function localityLabelKey(locality: VoiceLocality): string | null {
  if (locality === 'local') return 'detail.narration.localityLocal';
  if (locality === 'remote') return 'detail.narration.localityRemote';
  if (locality === 'unknown') return 'detail.narration.localityUnknown';
  return null;
}

function statusMessageKey(snapshot: NarrationSnapshot): string | null {
  if (snapshot.reason === 'unsupported_browser') return 'detail.narration.statusUnsupported';
  if (snapshot.reason === 'no_local_voice') return 'detail.narration.statusNoLocalVoice';
  if (snapshot.reason === 'no_matching_voice') return 'detail.narration.statusNoMatchingVoice';
  if (snapshot.reason === 'speech_error') return 'detail.narration.statusError';
  if (snapshot.reason === 'preempted') return 'detail.narration.statusPreempted';
  return null;
}

function useAvailableVoices(
  adapter: SpeechSynthesisAdapter,
  language: Language,
  strictLocalOnly: boolean,
): readonly SpeechVoiceInfo[] {
  const [voices, setVoices] = useState<readonly SpeechVoiceInfo[]>(() => adapter.getVoices());

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active) setVoices(adapter.getVoices());
    };
    const unsubscribe = adapter.onVoicesChanged(sync);
    void waitForVoices(adapter, 600).then((loaded) => {
      if (active) setVoices(loaded);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [adapter]);

  return useMemo(() => {
    const matching = voices.filter((voice) => matchesLanguageVoice(voice.lang, language));
    return strictLocalOnly ? matching.filter((voice) => voice.localService === true) : matching;
  }, [language, strictLocalOnly, voices]);
}

function formatBannerHeadline(
  snapshot: NarrationSnapshot,
  sectionCount: number,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  const reasonKey = statusMessageKey(snapshot);
  if (reasonKey) return t(reasonKey);
  if (!snapshot.activeSection) {
    return t('detail.narration.readySummary', { count: sectionCount });
  }
  const progress = t('detail.narration.sectionProgress', {
    current: snapshot.currentIndex + 1,
    total: snapshot.totalSections,
    label: snapshot.activeSection.label,
  });
  return snapshot.status === 'paused' ? `${progress} — ${t('detail.narration.statusPaused')}` : progress;
}

function formatLocalityLine(
  snapshot: NarrationSnapshot,
  t: ReturnType<typeof useTranslation>['t'],
): string | null {
  const localityKey = localityLabelKey(snapshot.voiceLocality);
  if (!localityKey) return null;
  const label = t(localityKey);
  return snapshot.voice ? `${label} · ${snapshot.voice.name}` : label;
}

const NarrationStatusBanner: React.FC<{
  readonly snapshot: NarrationSnapshot;
  readonly sectionCount: number;
}> = ({ snapshot, sectionCount }) => {
  const { t } = useTranslation();
  const isError = snapshot.status === 'error' || snapshot.status === 'unavailable';
  const headline = formatBannerHeadline(snapshot, sectionCount, t);
  const localityLine = formatLocalityLine(snapshot, t);
  const boxTone = isError
    ? 'border-amber-500/60 bg-slate-950/75 text-amber-200'
    : 'border-slate-800/80 bg-slate-950/60 text-slate-200';

  return (
    <div role="status" aria-live="polite" className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${boxTone}`}>
      <p className="font-medium">{headline}</p>
      {localityLine && (
        <p className="mt-1 font-mono text-[10px] tracking-wider text-slate-400 uppercase">{localityLine}</p>
      )}
    </div>
  );
};

interface NarrationControlsProps {
  readonly snapshot: NarrationSnapshot;
  readonly controller: NarrationController;
  readonly canStart: boolean;
  readonly onStart: () => void;
  readonly onJump: () => void;
}

const NarrationControls: React.FC<NarrationControlsProps> = ({
  snapshot,
  controller,
  canStart,
  onStart,
  onJump,
}) => {
  const { t } = useTranslation();
  const isPlaying = snapshot.status === 'playing';
  const isPaused = snapshot.status === 'paused';
  const isActive = isPlaying || isPaused;
  const atStart = snapshot.currentIndex <= 0;
  const atEnd = snapshot.currentIndex >= snapshot.totalSections - 1;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!isActive && (
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!canStart}
          onClick={onStart}
          icon={<Play size={15} aria-hidden="true" />}
        >
          {t('detail.narration.start')}
        </Button>
      )}
      {isPlaying && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={controller.pause}
          icon={<Pause size={15} aria-hidden="true" />}
        >
          {t('detail.narration.pause')}
        </Button>
      )}
      {isPaused && (
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={controller.resume}
          icon={<Play size={15} aria-hidden="true" />}
        >
          {t('detail.narration.resume')}
        </Button>
      )}
      {isActive && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => controller.stop()}
            icon={<Square size={14} aria-hidden="true" />}
          >
            {t('detail.narration.stop')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={atStart}
            onClick={controller.previous}
            aria-label={t('detail.narration.previous')}
            icon={<SkipBack size={15} aria-hidden="true" />}
          >
            <span className="hidden sm:inline">{t('detail.narration.previous')}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={controller.repeatSection}
            aria-label={t('detail.narration.repeat')}
            icon={<RotateCcw size={15} aria-hidden="true" />}
          >
            <span className="hidden sm:inline">{t('detail.narration.repeat')}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={atEnd}
            onClick={controller.next}
            aria-label={t('detail.narration.next')}
            icon={<SkipForward size={15} aria-hidden="true" />}
          >
            <span className="hidden sm:inline">{t('detail.narration.next')}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onJump}
            icon={<Crosshair size={14} aria-hidden="true" />}
          >
            {t('detail.narration.jumpToEvidence')}
          </Button>
        </>
      )}
    </div>
  );
};

interface NarrationOptionsRowProps {
  readonly hasReferences: boolean;
  readonly includeFullReferences: boolean;
  readonly onToggleFullReferences: (checked: boolean) => void;
  readonly voices: readonly SpeechVoiceInfo[];
  readonly selectedVoiceUri: string;
  readonly onSelectVoice: (uri: string) => void;
}

const NarrationOptionsRow: React.FC<NarrationOptionsRowProps> = ({
  hasReferences,
  includeFullReferences,
  onToggleFullReferences,
  voices,
  selectedVoiceUri,
  onSelectVoice,
}) => {
  const { t } = useTranslation();
  if (!hasReferences && voices.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-3">
      {hasReferences && (
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={includeFullReferences}
            onChange={(event) => onToggleFullReferences(event.target.checked)}
            className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan"
          />
          <span>{t('detail.narration.includeFullReferences')}</span>
        </label>
      )}
      {voices.length > 0 && (
        <div className="min-w-[200px]">
          <CyberSelect
            size="sm"
            aria-label={t('detail.narration.voiceLabel')}
            value={selectedVoiceUri}
            onChange={(event) => onSelectVoice(event.target.value)}
          >
            <option value="">{t('detail.narration.voiceAuto')}</option>
            {voices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {`${voice.name} (${voice.lang} · ${t(
                  voice.localService ? 'detail.narration.voiceLocalTag' : 'detail.narration.voiceRemoteTag',
                )})`}
              </option>
            ))}
          </CyberSelect>
        </div>
      )}
    </div>
  );
};

/**
 * Local read-aloud control bar for an archive entry (#619).
 * Reads attributed claims, assessments, contradicting sources, and unknowns in labeled sections
 * using local browser speech synthesis without microphone access or external data transfer.
 */
export const NarrationBar: React.FC<NarrationBarProps> = ({
  theory,
  language,
  references,
  assessedClaims,
  documentedHarm,
  speechAdapter,
}) => {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const strictLocalOnly = settings.hybridExecutionMode === 'local-only';
  const [includeFullReferences, setIncludeFullReferences] = useState(false);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');

  const adapter = useMemo(() => speechAdapter ?? createBrowserSpeechAdapter(), [speechAdapter]);
  const controller = useMemo<NarrationController>(() => createNarrationController(adapter), [adapter]);

  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  const voices = useAvailableVoices(adapter, language, strictLocalOnly);

  const sections: readonly NarrationSection[] = useMemo(
    () => buildClaimNarrationSections({
      theory,
      language,
      references,
      assessedClaims,
      documentedHarm,
      includeFullReferences,
    }),
    [assessedClaims, documentedHarm, includeFullReferences, language, references, theory],
  );

  // Stop playback whenever the entry, language, reference toggle, or privacy mode changes, or on unmount.
  useEffect(() => {
    return () => {
      controller.stop();
    };
  }, [controller, includeFullReferences, language, strictLocalOnly, theory.id]);

  const handleStart = () => {
    void controller.start(sections, {
      language,
      strictLocalOnly,
      preferredVoiceUri: selectedVoiceUri || undefined,
    });
  };

  const handleJump = () => {
    const targetId = snapshot.activeSection?.targetId;
    if (targetId) jumpToEvidenceElement(targetId);
  };

  return (
    <SectionPanel
      headingId="claim-narration"
      eyebrow={t('detail.narration.eyebrow')}
      title={t('detail.narration.title')}
      subtitle={t('detail.narration.subtitle')}
      icon={Volume2}
      accent="cyan"
    >
      <div className="space-y-3">
        <NarrationControls
          snapshot={snapshot}
          controller={controller}
          canStart={sections.length > 0}
          onStart={handleStart}
          onJump={handleJump}
        />
        <NarrationStatusBanner snapshot={snapshot} sectionCount={sections.length} />
        <NarrationOptionsRow
          hasReferences={references.length > 0}
          includeFullReferences={includeFullReferences}
          onToggleFullReferences={setIncludeFullReferences}
          voices={voices}
          selectedVoiceUri={selectedVoiceUri}
          onSelectVoice={setSelectedVoiceUri}
        />
      </div>
    </SectionPanel>
  );
};
