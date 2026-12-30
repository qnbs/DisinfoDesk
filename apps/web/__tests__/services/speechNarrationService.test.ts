import { afterEach, describe, expect, it, vi } from 'vitest';
import { claimAudioOwner, getActiveAudioOwner, stopAllAudio } from '@/services/audioOwnership';
import {
  createNarrationController,
  resolveNarrationVoice,
  type SpeechSynthesisAdapter,
  type SpeechVoiceInfo,
  type UtteranceHandle,
} from '@/services/speechNarrationService';
import type { NarrationSection } from '@/utils/claimNarration';

const SECTIONS: readonly NarrationSection[] = [
  { id: 's1', kind: 'claim', label: 'Claim 1', spokenText: 'Die Behauptung ist nicht belegt.', targetId: 'claim-1' },
  { id: 's2', kind: 'contradicting', label: 'Source 2', spokenText: 'Quelle zwei widerspricht ihr.', targetId: 'ref-2' },
];

const VOICES: readonly SpeechVoiceInfo[] = [
  { voiceURI: 'remote-de', name: 'Cloud German', lang: 'de-DE', localService: false },
  { voiceURI: 'local-de-at', name: 'Local Austrian', lang: 'de-AT', localService: true },
  { voiceURI: 'local-de-de', name: 'Local German', lang: 'de-DE', localService: true },
  { voiceURI: 'local-en-us', name: 'Local English', lang: 'en-US', localService: true },
];

function createFakeAdapter(initialVoices: readonly SpeechVoiceInfo[] = VOICES) {
  let voices = [...initialVoices];
  const voiceListeners = new Set<() => void>();
  const spoken: UtteranceHandle[] = [];
  let paused = false;
  let cancelCount = 0;
  let clock = 100;

  const adapter: SpeechSynthesisAdapter = {
    isSupported: true,
    getVoices: () => voices,
    onVoicesChanged: (listener) => {
      voiceListeners.add(listener);
      return () => voiceListeners.delete(listener);
    },
    createUtterance: (text) => ({
      text,
      lang: '',
      rate: 1,
      voice: null,
      onstart: null,
      onend: null,
      onerror: null,
    }),
    speak: (utterance) => {
      spoken.push(utterance);
    },
    pause: () => {
      paused = true;
    },
    resume: () => {
      paused = false;
    },
    cancel: () => {
      cancelCount += 1;
    },
    now: () => clock,
  };

  return {
    adapter,
    spoken,
    get paused() { return paused; },
    get cancelCount() { return cancelCount; },
    setClock: (value: number) => { clock = value; },
    emitVoices: (next: readonly SpeechVoiceInfo[]) => {
      voices = [...next];
      voiceListeners.forEach((listener) => listener());
    },
  };
}

afterEach(() => {
  stopAllAudio();
});

describe('resolveNarrationVoice (#619)', () => {
  it('prefers manual selection, then local exact region, and blocks remote voices in strict local-only mode', () => {
    const manual = resolveNarrationVoice({
      voices: VOICES,
      language: 'de',
      strictLocalOnly: true,
      preferredVoiceUri: 'local-de-at',
    });
    expect(manual.voice?.voiceURI).toBe('local-de-at');
    expect(manual.voiceLocality).toBe('local');

    const automatic = resolveNarrationVoice({
      voices: VOICES,
      language: 'de',
      strictLocalOnly: false,
    });
    expect(automatic.voice?.voiceURI).toBe('local-de-de');

    const remoteOnly = resolveNarrationVoice({
      voices: [VOICES[0]],
      language: 'de',
      strictLocalOnly: true,
    });
    expect(remoteOnly.voice).toBeNull();
    expect(remoteOnly.reason).toBe('no_local_voice');
  });
});

describe('createNarrationController & audioOwnership (#619)', () => {
  it('advances at most once per utterance, ignores stale callbacks, and supports pause/resume/repeat', async () => {
    const fake = createFakeAdapter();
    const controller = createNarrationController(fake.adapter);

    await controller.start(SECTIONS, { language: 'de', strictLocalOnly: true });
    expect(controller.getSnapshot().status).toBe('playing');
    expect(controller.getSnapshot().activeSection?.id).toBe('s1');
    expect(getActiveAudioOwner()).toBe('claim-narration');

    fake.setClock(142);
    fake.spoken[0].onstart?.();
    expect(controller.getSnapshot().firstAudioLatencyMs).toBe(42);

    // Pause and resume
    controller.pause();
    expect(controller.getSnapshot().status).toBe('paused');
    controller.resume();
    expect(controller.getSnapshot().status).toBe('playing');

    // Duplicate onend on utterance 0 must advance to section 1 only once
    fake.spoken[0].onend?.();
    fake.spoken[0].onend?.();
    expect(controller.getSnapshot().activeSection?.id).toBe('s2');
    expect(fake.spoken).toHaveLength(2);

    // Stale error from utterance 0 must be ignored
    fake.spoken[0].onerror?.({ error: 'canceled' });
    expect(controller.getSnapshot().status).toBe('playing');

    // Pause and navigate (repeat/next) must resume the synthesizer so playback does not stay silent
    controller.pause();
    expect(fake.paused).toBe(true);
    controller.repeatSection();
    expect(fake.paused).toBe(false);
    expect(controller.getSnapshot().status).toBe('playing');
    expect(controller.getSnapshot().activeSection?.id).toBe('s2');
    expect(fake.spoken).toHaveLength(3);
    expect(fake.spoken[2].text).toBe('Quelle zwei widerspricht ihr.');
  });

  it('waits boundedly for voiceschanged when the initial voice list is empty', async () => {
    const fake = createFakeAdapter([]);
    const controller = createNarrationController(fake.adapter);

    const startPromise = controller.start(SECTIONS, {
      language: 'de',
      strictLocalOnly: true,
      voiceWaitTimeoutMs: 200,
    });
    fake.emitVoices([VOICES[2]]);

    const snap = await startPromise;
    expect(snap.status).toBe('playing');
    expect(snap.voice?.voiceURI).toBe('local-de-de');
  });

  it('stops local narration immediately when DebunkChat live audio or local dictation claims audio ownership', async () => {
    const fake = createFakeAdapter();
    const controller = createNarrationController(fake.adapter);

    await controller.start(SECTIONS, { language: 'de', strictLocalOnly: true });
    expect(getActiveAudioOwner()).toBe('claim-narration');

    const releaseSpy = vi.fn();
    const dictationLease = claimAudioOwner('debunk-dictation', releaseSpy);
    expect(getActiveAudioOwner()).toBe('debunk-dictation');
    expect(controller.getSnapshot().status).toBe('idle');
    expect(controller.getSnapshot().reason).toBe('preempted');

    // Starting live mode releases dictation cleanly; exact one owner at all times
    const liveLease = claimAudioOwner('debunk-live', vi.fn());
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    expect(dictationLease.isActive()).toBe(false);
    expect(liveLease.isActive()).toBe(true);
    expect(getActiveAudioOwner()).toBe('debunk-live');

    // Releasing the stale dictation lease does not touch live ownership
    dictationLease.release();
    expect(getActiveAudioOwner()).toBe('debunk-live');
    liveLease.release();
    expect(getActiveAudioOwner()).toBeNull();
  });

  it('does not preempt a newer live audio session when narration was still awaiting voices', async () => {
    const fake = createFakeAdapter([]);
    const controller = createNarrationController(fake.adapter);

    const pendingStart = controller.start(SECTIONS, {
      language: 'de',
      strictLocalOnly: true,
      voiceWaitTimeoutMs: 200,
    });
    // Newer user action claims audio ownership while narration is waiting for voiceschanged
    const liveRelease = vi.fn();
    const liveLease = claimAudioOwner('debunk-live', liveRelease);

    fake.emitVoices([VOICES[2]]);
    await pendingStart;

    expect(liveRelease).not.toHaveBeenCalled();
    expect(liveLease.isActive()).toBe(true);
    expect(getActiveAudioOwner()).toBe('debunk-live');
    expect(controller.getSnapshot().status).toBe('idle');
    expect(controller.getSnapshot().reason).toBe('preempted');
    liveLease.release();
  });
});
