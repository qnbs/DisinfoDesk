import type { Language } from '../types';
import type { NarrationSection } from '../utils/claimNarration';
import { claimAudioOwner, type AudioLease } from './audioOwnership';

export interface SpeechVoiceInfo {
  readonly voiceURI: string;
  readonly name: string;
  readonly lang: string;
  readonly localService: boolean;
  readonly default?: boolean;
}

export interface UtteranceHandle {
  text: string;
  lang: string;
  rate: number;
  voice: SpeechVoiceInfo | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
}

export interface SpeechSynthesisAdapter {
  readonly isSupported: boolean;
  readonly getVoices: () => readonly SpeechVoiceInfo[];
  readonly onVoicesChanged: (listener: () => void) => () => void;
  readonly createUtterance: (text: string) => UtteranceHandle;
  readonly speak: (utterance: UtteranceHandle) => void;
  readonly pause: () => void;
  readonly resume: () => void;
  readonly cancel: () => void;
  readonly now: () => number;
}

export type NarrationStatus = 'idle' | 'playing' | 'paused' | 'unavailable' | 'error';

export type NarrationReason =
  | 'ok'
  | 'unsupported_browser'
  | 'empty_sections'
  | 'no_matching_voice'
  | 'no_local_voice'
  | 'speech_error'
  | 'preempted';

export type VoiceLocality = 'local' | 'remote' | 'unknown' | 'none';

export interface NarrationSnapshot {
  readonly status: NarrationStatus;
  readonly reason: NarrationReason;
  readonly currentIndex: number;
  readonly totalSections: number;
  readonly activeSection: NarrationSection | null;
  readonly voice: SpeechVoiceInfo | null;
  readonly voiceLocality: VoiceLocality;
  readonly firstAudioLatencyMs: number | null;
}

export interface StartNarrationOptions {
  readonly language: Language;
  readonly strictLocalOnly: boolean;
  readonly preferredVoiceUri?: string;
  readonly rate?: number;
  readonly startIndex?: number;
  readonly voiceWaitTimeoutMs?: number;
}

export interface VoiceResolution {
  readonly voice: SpeechVoiceInfo | null;
  readonly voiceLocality: VoiceLocality;
  readonly reason: NarrationReason;
}

export interface VoiceResolutionParams {
  readonly voices: readonly SpeechVoiceInfo[];
  readonly language: Language;
  readonly strictLocalOnly: boolean;
  readonly preferredVoiceUri?: string;
}

interface UtteranceBinding {
  readonly utterance: UtteranceHandle;
  readonly job: number;
  readonly token: number;
  readonly index: number;
}

interface SpeakStep {
  readonly job: number;
  readonly index: number;
}

interface VoiceWaitRequest {
  readonly adapter: SpeechSynthesisAdapter;
  readonly timeoutMs?: number;
}

const PREFERRED_LOCALES: Readonly<Record<Language, readonly string[]>> = {
  en: ['en-us', 'en-gb'],
  de: ['de-de', 'de-at', 'de-ch'],
};

const IDLE_SNAPSHOT: NarrationSnapshot = {
  status: 'idle',
  reason: 'ok',
  currentIndex: -1,
  totalSections: 0,
  activeSection: null,
  voice: null,
  voiceLocality: 'none',
  firstAudioLatencyMs: null,
};

function normalizeLang(lang: string): string {
  return lang.trim().replace(/_/g, '-').toLowerCase();
}

export function matchesLanguageVoice(voice: Pick<SpeechVoiceInfo, 'lang'>, language: Language): boolean {
  const norm = normalizeLang(voice.lang);
  return norm === language || norm.startsWith(`${language}-`);
}

function voiceRank(voice: SpeechVoiceInfo, language: Language): number {
  const norm = normalizeLang(voice.lang);
  const preferredIndex = PREFERRED_LOCALES[language].indexOf(norm);
  const exactBonus = preferredIndex >= 0 ? 15 - preferredIndex * 2 : 0;
  const localBonus = voice.localService ? 20 : 0;
  const defaultBonus = voice.default ? 2 : 0;
  return localBonus + exactBonus + defaultBonus;
}

function localityOf(voice: SpeechVoiceInfo | null): VoiceLocality {
  if (!voice) return 'none';
  return voice.localService ? 'local' : 'remote';
}

function missingVoiceResolution(params: Pick<VoiceResolutionParams, 'strictLocalOnly' | 'voices'>): VoiceResolution {
  if (params.strictLocalOnly) {
    return { voice: null, voiceLocality: 'none', reason: 'no_local_voice' };
  }
  const hasAnyVoices = params.voices.length > 0;
  return {
    voice: null,
    voiceLocality: hasAnyVoices ? 'none' : 'unknown',
    reason: hasAnyVoices ? 'no_matching_voice' : 'ok',
  };
}

/**
 * Selects a compatible speech synthesis voice according to priority:
 * manual choice -> exact language region -> compatible base language.
 * In strict local-only mode, only explicitly local voices (`localService === true`) are allowed (#619).
 */
export function resolveNarrationVoice(params: VoiceResolutionParams): VoiceResolution {
  const { voices, language, strictLocalOnly, preferredVoiceUri } = params;
  const compatible = voices.filter((voice) => matchesLanguageVoice(voice, language));
  const eligible = strictLocalOnly ? compatible.filter((voice) => voice.localService === true) : compatible;

  if (eligible.length === 0) {
    return missingVoiceResolution(params);
  }

  const manual = preferredVoiceUri ? eligible.find((voice) => voice.voiceURI === preferredVoiceUri) : undefined;
  const chosen = manual ?? [...eligible].sort((a, b) => voiceRank(b, language) - voiceRank(a, language))[0];
  return { voice: chosen, voiceLocality: localityOf(chosen), reason: 'ok' };
}

/** Waits briefly for browsers that populate `speechSynthesis.getVoices()` asynchronously. */
export function waitForVoices(
  adapter: SpeechSynthesisAdapter,
  timeoutMs = 600,
): Promise<readonly SpeechVoiceInfo[]> {
  return waitForVoicesWithRequest({ adapter, timeoutMs });
}

function waitForVoicesWithRequest({ adapter, timeoutMs = 600 }: VoiceWaitRequest): Promise<readonly SpeechVoiceInfo[]> {
  const existing = adapter.getVoices();
  const shouldWait = existing.length === 0 && adapter.isSupported && timeoutMs > 0;
  if (!shouldWait) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsubscribe();
      resolve(adapter.getVoices());
    };
    const unsubscribe = adapter.onVoicesChanged(() => {
      if (adapter.getVoices().length > 0) finish();
    });
    const timer = setTimeout(finish, timeoutMs);
  });
}

function readNativeVoices(synth?: SpeechSynthesis): readonly SpeechVoiceInfo[] {
  // Preserve native SpeechSynthesisVoice instances so assigning `utterance.voice` never throws TypeError.
  return synth ? synth.getVoices() : [];
}

function subscribeVoicesChanged(synth: SpeechSynthesis | undefined, listener: () => void): () => void {
  if (!synth || typeof synth.addEventListener !== 'function') return () => undefined;
  synth.addEventListener('voiceschanged', listener);
  return () => synth.removeEventListener('voiceschanged', listener);
}

function speakNativeUtterance(synth: SpeechSynthesis | undefined, utterance: UtteranceHandle): void {
  if (!synth) return;
  const nativeUtterance = utterance as unknown as SpeechSynthesisUtterance;
  const targetUri = utterance.voice?.voiceURI;
  const matched = targetUri ? synth.getVoices().find((v) => v.voiceURI === targetUri) : undefined;
  if (matched) nativeUtterance.voice = matched;
  synth.speak(nativeUtterance);
}

function readMonotonicNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function createNativeUtterance(
  UtteranceCtor: typeof SpeechSynthesisUtterance | undefined,
  text: string,
): UtteranceHandle {
  if (!UtteranceCtor) throw new Error('SPEECH_SYNTHESIS_UNAVAILABLE');
  return new UtteranceCtor(text) as unknown as UtteranceHandle;
}

function invokeSynthAction(synth: SpeechSynthesis | undefined, action: 'pause' | 'resume' | 'cancel'): void {
  synth?.[action]();
}

function readBrowserSpeechGlobals(): {
  synth: SpeechSynthesis | undefined;
  UtteranceCtor: typeof SpeechSynthesisUtterance | undefined;
} {
  if (typeof window === 'undefined') return { synth: undefined, UtteranceCtor: undefined };
  return { synth: window.speechSynthesis, UtteranceCtor: window.SpeechSynthesisUtterance };
}

/** Builds the default Web Speech API adapter without requesting any microphone or network access. */
export function createBrowserSpeechAdapter(): SpeechSynthesisAdapter {
  const { synth, UtteranceCtor } = readBrowserSpeechGlobals();

  return {
    isSupported: Boolean(synth && UtteranceCtor),
    getVoices: () => readNativeVoices(synth),
    onVoicesChanged: (listener) => subscribeVoicesChanged(synth, listener),
    createUtterance: (text) => createNativeUtterance(UtteranceCtor, text),
    speak: (utterance) => speakNativeUtterance(synth, utterance),
    pause: () => invokeSynthAction(synth, 'pause'),
    resume: () => invokeSynthAction(synth, 'resume'),
    cancel: () => invokeSynthAction(synth, 'cancel'),
    now: readMonotonicNow,
  };
}

export interface NarrationController {
  readonly getSnapshot: () => NarrationSnapshot;
  readonly subscribe: (listener: (snapshot: NarrationSnapshot) => void) => () => void;
  readonly start: (sections: readonly NarrationSection[], options: StartNarrationOptions) => Promise<NarrationSnapshot>;
  readonly pause: () => void;
  readonly resume: () => void;
  readonly stop: (reason?: NarrationReason) => void;
  readonly next: () => void;
  readonly previous: () => void;
  readonly repeatSection: () => void;
  readonly jumpToSection: (index: number) => void;
}

class NarrationSession implements NarrationController {
  private readonly adapter: SpeechSynthesisAdapter;
  private readonly listeners = new Set<(next: NarrationSnapshot) => void>();
  private snapshot: NarrationSnapshot = IDLE_SNAPSHOT;
  private sections: readonly NarrationSection[] = [];
  private activeJob = 0;
  private activeUtterance = 0;
  private options: StartNarrationOptions | null = null;
  private voice: SpeechVoiceInfo | null = null;
  private locality: VoiceLocality = 'none';
  private startedAt = 0;
  private lease: AudioLease | null = null;

  constructor(adapter: SpeechSynthesisAdapter) {
    this.adapter = adapter;
  }

  readonly getSnapshot = (): NarrationSnapshot => this.snapshot;

  readonly subscribe = (listener: (snapshot: NarrationSnapshot) => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private emit(next: NarrationSnapshot): void {
    this.snapshot = next;
    this.listeners.forEach((listener) => listener(next));
  }

  private releaseLease(): void {
    const current = this.lease;
    this.lease = null;
    current?.release();
  }

  private isCurrent(binding: Pick<UtteranceBinding, 'job' | 'token'>): boolean {
    return binding.job === this.activeJob && binding.token === this.activeUtterance;
  }

  private isActivePlayback(): boolean {
    return this.snapshot.status === 'playing' || this.snapshot.status === 'paused';
  }

  readonly stop = (reason: NarrationReason = 'ok'): void => {
    this.activeJob += 1;
    this.activeUtterance += 1;
    this.adapter.cancel();
    this.releaseLease();
    this.emit({
      ...IDLE_SNAPSHOT,
      reason,
      voice: this.voice,
      voiceLocality: this.locality,
    });
  };

  readonly pause = (): void => {
    if (this.snapshot.status !== 'playing') return;
    this.adapter.pause();
    this.emit({ ...this.snapshot, status: 'paused' });
  };

  readonly resume = (): void => {
    if (this.snapshot.status !== 'paused') return;
    this.adapter.resume();
    this.emit({ ...this.snapshot, status: 'playing' });
  };

  readonly jumpToSection = (index: number): void => {
    if (this.sections.length === 0 || !this.isActivePlayback()) return;
    const bounded = Math.min(Math.max(index, 0), this.sections.length - 1);
    this.speakStep({ job: this.activeJob, index: bounded });
  };

  readonly next = (): void => this.jumpToSection(this.snapshot.currentIndex + 1);

  readonly previous = (): void => this.jumpToSection(this.snapshot.currentIndex - 1);

  readonly repeatSection = (): void => this.jumpToSection(this.snapshot.currentIndex);

  private bindUtterance(binding: UtteranceBinding): void {
    let settled = false;
    binding.utterance.onstart = () => {
      if (!this.isCurrent(binding) || this.snapshot.firstAudioLatencyMs !== null) return;
      const elapsed = Math.max(0, Math.round(this.adapter.now() - this.startedAt));
      this.emit({ ...this.snapshot, firstAudioLatencyMs: elapsed });
    };
    binding.utterance.onend = () => {
      if (settled || !this.isCurrent(binding)) return;
      settled = true;
      this.speakStep({ job: binding.job, index: binding.index + 1 });
    };
    binding.utterance.onerror = () => {
      if (settled || !this.isCurrent(binding)) return;
      settled = true;
      this.releaseLease();
      this.emit({ ...this.snapshot, status: 'error', reason: 'speech_error' });
    };
  }

  private speakStep({ job, index }: SpeakStep): void {
    if (job !== this.activeJob) return;
    if (index < 0 || index >= this.sections.length) {
      this.releaseLease();
      this.emit({ ...IDLE_SNAPSHOT, voice: this.voice, voiceLocality: this.locality });
      return;
    }

    const section = this.sections[index];
    const token = ++this.activeUtterance;
    this.adapter.cancel();
    this.emit({
      status: 'playing',
      reason: 'ok',
      currentIndex: index,
      totalSections: this.sections.length,
      activeSection: section,
      voice: this.voice,
      voiceLocality: this.locality,
      firstAudioLatencyMs: this.snapshot.firstAudioLatencyMs,
    });

    const utterance = this.adapter.createUtterance(section.spokenText);
    utterance.lang = this.voice?.lang ?? (this.options?.language === 'de' ? 'de-DE' : 'en-US');
    utterance.rate = this.options?.rate ?? 1;
    utterance.voice = this.voice;
    this.bindUtterance({ utterance, job, token, index });
    this.adapter.speak(utterance);
    // Explicitly resume because some browsers keep synthesis paused after cancel() + speak().
    this.adapter.resume();
  }

  readonly start = async (
    nextSections: readonly NarrationSection[],
    options: StartNarrationOptions,
  ): Promise<NarrationSnapshot> => {
    const job = ++this.activeJob;
    this.activeUtterance += 1;
    this.adapter.cancel();
    this.releaseLease();

    if (!this.adapter.isSupported) {
      this.emit({ ...IDLE_SNAPSHOT, status: 'unavailable', reason: 'unsupported_browser' });
      return this.snapshot;
    }
    if (nextSections.length === 0) {
      this.emit({ ...IDLE_SNAPSHOT, status: 'idle', reason: 'empty_sections' });
      return this.snapshot;
    }

    // Claim ownership BEFORE awaiting voices so a newer audio action (e.g. DebunkChat live)
    // immediately preempts this pending start instead of being overwritten when voices resolve.
    this.lease = claimAudioOwner('claim-narration', () => {
      if (job === this.activeJob) this.stop('preempted');
    });

    this.startedAt = this.adapter.now();
    const voices = await waitForVoicesWithRequest({ adapter: this.adapter, timeoutMs: options.voiceWaitTimeoutMs ?? 600 });
    if (job !== this.activeJob) return this.snapshot;

    const resolution = resolveNarrationVoice({
      voices,
      language: options.language,
      strictLocalOnly: options.strictLocalOnly,
      preferredVoiceUri: options.preferredVoiceUri,
    });
    this.voice = resolution.voice;
    this.locality = resolution.voiceLocality;

    if (resolution.reason !== 'ok') {
      this.releaseLease();
      this.emit({
        ...IDLE_SNAPSHOT,
        status: 'unavailable',
        reason: resolution.reason,
        voice: null,
        voiceLocality: resolution.voiceLocality,
      });
      return this.snapshot;
    }

    this.sections = nextSections;
    this.options = options;
    const initialIndex = Math.min(Math.max(options.startIndex ?? 0, 0), this.sections.length - 1);
    this.snapshot = { ...IDLE_SNAPSHOT, firstAudioLatencyMs: null };
    this.speakStep({ job, index: initialIndex });
    return this.snapshot;
  };
}

/**
 * Stateful, job-tokenized local narration controller (#619).
 * Guarantees at most one queue advancement per utterance, ignores stale callbacks,
 * and coordinates exclusive audio ownership with DebunkChat live and dictation sessions.
 */
export function createNarrationController(
  adapter: SpeechSynthesisAdapter = createBrowserSpeechAdapter(),
): NarrationController {
  return new NarrationSession(adapter);
}
