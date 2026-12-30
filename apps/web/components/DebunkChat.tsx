
import React, {
  useState, useRef, useEffect, useCallback, useMemo, createContext, useContext
} from 'react';
import { executionSignal, planForTask, requireProvider } from '../services/hybrid/executionAccess';
import { claimAudioOwner, type AudioLease } from '../services/audioOwnership';
import { aiConfigFromSettings } from '../services/aiOrchestrationService';
import { connectLiveSession, base64ToUint8Array, blobToB64 } from '../services/geminiService';
import { namedProviderError } from '../utils/providerErrors';
import {
  streamRoutedChat,
  resetChatSessionsForProvider,
} from '../services/chatRoutingService';
import {
  buildChatFinalizePayload,
  resolveStreamResponseOnError,
} from '../utils/chatFinalize';
import { dbService } from '../services/dbService';
import { MEDIA_ITEMS } from '../constants';
import { getStaticTheories } from '../utils/theoryCatalog';
import { AUTHORS_FULL } from '../data/enriched';
import { Trash2, Cpu, Save, FileDown } from 'lucide-react';
import { exportChatPDF } from '../services/pdfExportService';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import { useSettings } from '../contexts/SettingsContext';
import type { AIProvider, Message } from '../types';
import { missingKey } from '../services/missingKey';
import type { HybridExecutionMode } from '../services/hybrid/types';
import { answeredTurns, conversation } from '../utils/chatConversation';
import { NoKeyNotice } from './ui/NoKeyNotice';
import { PageHeader, PageFrame, Button } from './ui/Common';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  setChatInput, clearSentDraft, setChatThinking, addChatMessage, updateLastChatMessage, setReplyOrigin, setReplyMadeBy, finalizeLastChatMessage, cancelStreamingReply, clearChat
} from '../store/slices/uiSlice';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { useToast } from '../contexts/ToastContext';
import { playSound } from '../utils/microInteractions';
import { ChatEmptyState, ChatSkeleton, TextMessageBubble } from './chat/ChatMessageView';
import { ChatLiveOverlay } from './chat/ChatLiveOverlay';
import { ChatComposer, ChatProviderBar, ChatQuickActions } from './chat/ChatComposer';
type LiveSession = Awaited<ReturnType<typeof connectLiveSession>>;
type LiveActivity = 'LISTENING' | 'SPEAKING' | 'IDLE';

function audioContextConstructor(): typeof AudioContext | undefined {
  return window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
}

function voiceActivity(rms: number, previous: LiveActivity): LiveActivity {
  if (previous === 'SPEAKING') return previous;
  if (rms > 0.02) return 'LISTENING';
  return rms < 0.01 ? 'IDLE' : previous;
}

async function sendMicrophoneSamples(samples: Float32Array, session: LiveSession, signal: AbortSignal) {
  const pcm16 = Int16Array.from(samples, (sample) => sample * 0x7fff);
  const data = await blobToB64(new Blob([pcm16.buffer], { type: 'audio/pcm' }));
  if (signal.aborted) return;
  session.sendRealtimeInput({ audio: { mimeType: 'audio/pcm;rate=16000', data } });
}

const buildContextBrief = (contextId: string | null, language: 'de' | 'en') => {
    if (!contextId) return undefined;

    const theories = getStaticTheories(language);
    const theory = theories.find((entry) => entry.id === contextId);
    if (!theory) return `Context ID: ${contextId}`;

    const theoryTagSet = new Set([theory.title, ...theory.tags].map((tag) => tag.toLowerCase()));

    const relatedMedia = MEDIA_ITEMS.filter((item) =>
        item.relatedTheoryTags.some((tag) => theoryTagSet.has(tag.toLowerCase())) ||
        item.tags.some((tag) => theoryTagSet.has(tag.toLowerCase()))
    ).slice(0, 8);

    const relatedAuthors = AUTHORS_FULL.filter((author) =>
        author.focusAreas.some((focus) => theoryTagSet.has(focus.toLowerCase()))
    ).slice(0, 8);

    const mediaLines = relatedMedia.map((item) => `- ${item.title} (${item.type}, ${item.year})`).join('\n');
    const authorLines = relatedAuthors.map((author) => `- ${author.name} (${author.nationality})`).join('\n');

    return [
        `Active theory: ${theory.title}`,
        `Short description: ${theory.shortDescription}`,
        `Tags: ${theory.tags.join(', ')}`,
        mediaLines ? `Related media:\n${mediaLines}` : '',
        authorLines
            ? `Authors in the archive with the same topic. This is no evidence of a relationship, agreement or endorsement:\n${authorLines}`
            : '',
    ].filter(Boolean).join('\n\n');
};

// --- 2. LOGIC HOOK ---

type Target = Parameters<typeof missingKey>[1];
type ChatTask = 'debunkChat' | 'liveAudioSession';

/** Asks for a key before a request that would fail, instead of answering with an error. */
function useKeyCheck() {
  const [notice, setNotice] = useState<{ provider: AIProvider; task: ChatTask } | null>(null);
  const current = useRef<symbol | null>(null);
  useEffect(() => {
    return () => { current.current = null; };
  }, []);

  /** 'superseded' if the check was cancelled, or another one is still running. Nothing may be sent then. */
  const checkKey = async (task: ChatTask, target: Target): Promise<'present' | 'missing' | 'superseded'> => {
    if (current.current) return 'superseded';
    const check = Symbol(task);
    current.current = check;
    // If it cannot be known, the request itself says what is wrong.
    const provider = await missingKey(task, target).catch(() => null);
    if (current.current !== check) return 'superseded';
    current.current = null;
    setNotice(provider && { provider, task });
    return provider ? 'missing' : 'present';
  };

  const clearKeyNotice = () => {
    current.current = null;
    setNotice(null);
  };

  return { keyNotice: notice, checkKey, clearKeyNotice };
}

/** Scrolls inside the container; scrollIntoView would make the page jump. */
const useScrollToEnd = (containerRef: React.RefObject<HTMLDivElement | null>, [messages, loading, notice]: readonly [unknown, unknown, unknown]) => {
  useEffect(() => {
    const container = containerRef.current;
    container?.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [containerRef, messages, loading, notice]);
};

const closeAudio = (context: AudioContext | null): void => {
  if (context && context.state !== 'closed') void context.close().catch(() => undefined);
};

interface LiveSessionResources {
  readonly requestRef: React.MutableRefObject<AbortController | null>;
  readonly streamRef: React.MutableRefObject<MediaStream | null>;
  readonly processorRef: React.MutableRefObject<ScriptProcessorNode | null>;
  readonly inputContextRef: React.MutableRefObject<AudioContext | null>;
  readonly audioContextRef: React.MutableRefObject<AudioContext | null>;
  readonly nextStartTimeRef: React.MutableRefObject<number>;
  readonly onReset: () => void;
}

function teardownLiveSession(resources: LiveSessionResources): void {
  const request = resources.requestRef.current;
  resources.requestRef.current = null;
  if (!request) return;
  request.abort();
  resources.streamRef.current?.getTracks().forEach((track) => track.stop());
  resources.streamRef.current = null;
  if (resources.processorRef.current) {
    resources.processorRef.current.onaudioprocess = null;
    resources.processorRef.current.disconnect();
    resources.processorRef.current = null;
  }
  [resources.inputContextRef.current, resources.audioContextRef.current].forEach(closeAudio);
  resources.inputContextRef.current = null;
  resources.audioContextRef.current = null;
  resources.nextStartTimeRef.current = 0;
  resources.onReset();
}

function useLiveAudioLease() {
  const leaseRef = useRef<AudioLease | null>(null);
  return useMemo(() => ({
    claim: (onPreempt: () => void) => {
      leaseRef.current = claimAudioOwner('debunk-live', onPreempt);
    },
    release: () => {
      const current = leaseRef.current;
      leaseRef.current = null;
      current?.release();
    },
  }), []);
}

function useLiveSessionState() {
  const [mode, setMode] = useState<'TEXT' | 'LIVE'>('TEXT');
  const [liveStatus, setLiveStatus] = useState<'IDLE' | 'CONNECTING' | 'CONNECTED'>('IDLE');
  const [liveState, setLiveState] = useState<LiveActivity>('IDLE');
  const liveRequestRef = useRef<AbortController | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveLease = useLiveAudioLease();

  const stopLiveSession = useCallback(() => {
    liveLease.release();
    teardownLiveSession({
      requestRef: liveRequestRef,
      streamRef,
      processorRef,
      inputContextRef,
      audioContextRef,
      nextStartTimeRef,
      onReset: () => {
        setLiveStatus('IDLE');
        setLiveState('IDLE');
        setMode('TEXT');
      },
    });
  }, [liveLease]);

  return {
    mode, setMode, liveStatus, setLiveStatus, liveState, setLiveState,
    liveRequestRef, inputContextRef, audioContextRef, nextStartTimeRef,
    processorRef, streamRef, liveLease, stopLiveSession,
  };
}

const useDebunkChatLogic = () => {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const { settings } = useSettings();
  const dispatch = useAppDispatch();
  const { showToast } = useToast();
  
  const messages: Message[] = useAppSelector(state => state.ui.chat.messages);
  const input = useAppSelector(state => state.ui.chat.input);
  const loading = useAppSelector(state => state.ui.chat.isThinking);
  const activeContextId = useAppSelector(state => state.ui.chat.activeContextId);
  const allTheories = useAppSelector(state => (state.theories ? selectAllTheories(state) : undefined));
  
  const { keyNotice, checkKey, clearKeyNotice } = useKeyCheck();

  const abortControllerRef = useRef<AbortController | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const voiceAvailable = planForTask('liveAudioSession', aiConfigFromSettings(settings)).primary === 'provider';
  const {
    mode, setMode, liveStatus, setLiveStatus, liveState, setLiveState,
    liveRequestRef, inputContextRef, audioContextRef, nextStartTimeRef,
    processorRef, streamRef, liveLease, stopLiveSession,
  } = useLiveSessionState();

  // Cleanup
  useEffect(() => {
    return () => {
      stopLiveSession();
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      dispatch(cancelStreamingReply(t('chat.stoppedNote')));
    };
  }, [dispatch, activeContextId, t, stopLiveSession]);

  useScrollToEnd(chatContainerRef, [messages, loading, keyNotice]);

  // --- LIVE MODE HANDLERS ---

  const initAudioContext = () => {
      if (!audioContextRef.current) {
          const AudioCtx = audioContextConstructor();
          if (!AudioCtx) return;
          audioContextRef.current = new AudioCtx({ sampleRate: 24000 });
      }
  };

  const playAudioChunk = async (base64Data: string, signal: AbortSignal) => {
      const context = audioContextRef.current;
      if (!context) return;
      try {
          signal.throwIfAborted();
          if (context.state === 'suspended') await context.resume();
          signal.throwIfAborted();
          const bytes = base64ToUint8Array(base64Data);
          const samples = Float32Array.from(new Int16Array(bytes.buffer), (sample) => sample / 32768);
          const buffer = context.createBuffer(1, samples.length, 24000);
          buffer.copyToChannel(samples, 0);
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(context.destination);
          const start = Math.max(context.currentTime, nextStartTimeRef.current);
          source.start(start);
          nextStartTimeRef.current = start + buffer.duration;
          setLiveState('SPEAKING');
          source.onended = () => {
              if (signal.aborted) return;
              if (context.currentTime >= nextStartTimeRef.current - 0.1) setLiveState('IDLE');
          };
      } catch (error) {
          if (signal.aborted) return;
          if (import.meta.env.DEV) console.error('Audio playback failed', error);
      }
  };

  const openMicrophone = async (signal: AbortSignal) => {
      initAudioContext();
      const context = audioContextRef.current;
      if (context?.state === 'suspended') await context.resume();
      signal.throwIfAborted();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (signal.aborted) stream.getTracks().forEach((track) => track.stop());
      signal.throwIfAborted();
      streamRef.current = stream;
      return stream;
  };

  const connectMicrophone = (stream: MediaStream, session: LiveSession, signal: AbortSignal) => {
      const AudioCtx = audioContextConstructor();
      if (!AudioCtx) throw new Error('BROWSER_AUDIO_UNAVAILABLE');
      const context = new AudioCtx({ sampleRate: 16000 });
      inputContextRef.current = context;
      const source = context.createMediaStreamSource(stream);
      const processor = context.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      processor.onaudioprocess = ({ inputBuffer }) => {
          if (signal.aborted) return;
          const samples = inputBuffer.getChannelData(0);
          const rms = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
          setLiveState((previous) => voiceActivity(rms, previous));
          void sendMicrophoneSamples(samples, session, signal).catch(() => undefined);
      };
      source.connect(processor);
      processor.connect(context.destination);
  };

  const startLiveSession = async () => {
      if (await checkKey('liveAudioSession', aiConfigFromSettings(settings)) !== 'present') return;
      if (liveRequestRef.current) return;
      const request = new AbortController();
      const target = aiConfigFromSettings(settings, { signal: request.signal });
      let signal: AbortSignal;
      try {
          signal = requireProvider('liveAudioSession', target);
      } catch {
          showToast(t('services.routing.policyUnavailable'), 'error');
          return;
      }
      liveRequestRef.current = request;
      liveLease.claim(() => { if (liveRequestRef.current === request) stopLiveSession(); });
      signal.addEventListener('abort', stopLiveSession, { once: true });
      setMode('LIVE');
      setLiveStatus('CONNECTING');

      try {
          const stream = await openMicrophone(signal);
          const session = await connectLiveSession(
              (audio) => { void playAudioChunk(audio, signal); },
              (cause) => {
                  if (signal.aborted) return;
                  stopLiveSession();
                  showToast(namedProviderError(cause, language) ?? t('chat.liveEnded'), 'error');
              },
              language,
              buildContextBrief(activeContextId, language),
              { ...target, signal },
          );
          signal.throwIfAborted();
          connectMicrophone(stream, session, signal);
          setLiveStatus('CONNECTED');

      } catch (e) {
          if (signal.aborted) return;
          stopLiveSession();
          if (import.meta.env.DEV) console.error('Live session failed', e);
          showToast(namedProviderError((e as Error).message, language) ?? t('chat.liveFailed'), 'error');
      }
  };

  // --- TEXT MODE LOGIC ---

  const sendMessage = async (manualMsg?: string) => {
    const text = manualMsg || input;
    if (!text.trim() || loading) return;
    const key = await checkKey('debunkChat', aiConfigFromSettings(settings));
    // A ready-made question becomes the draft, so that it is not lost on the way to the settings.
    if (key === 'missing' && manualMsg) dispatch(setChatInput(manualMsg));
    if (key !== 'present') return;
    await handleSend(text, settings.hybridExecutionMode);
  };

  const sendWithoutAI = () => {
    clearKeyNotice();
    void handleSend(input, 'heuristics-only');
  };

  const handleSend = useCallback(async (textToSend: string, hybridExecutionMode: HybridExecutionMode) => {
    if (!textToSend.trim() || loading) return;

    playSound('send', settings.soundEnabled);

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const policySignal = executionSignal();
    const cancelForPolicy = () => {
        if (abortControllerRef.current !== controller) return;
        abortControllerRef.current = null;
        controller.abort();
        dispatch(cancelStreamingReply(t('chat.stoppedNote')));
    };
    policySignal.addEventListener('abort', cancelForPolicy, { once: true });

    dispatch(clearSentDraft(textToSend));
    dispatch(addChatMessage({ role: 'user', text: textToSend, timestamp: Date.now() }));
    dispatch(setChatThinking(true));
    dispatch(addChatMessage({ role: 'model', text: '', isStreaming: true }));

    const history = answeredTurns(messages);
    let fullResponse = "";
    let answered = false;
    
    try {
        const stream = streamRoutedChat(
          history,
          textToSend,
          language,
          {
            provider: settings.aiProvider || 'gemini',
            model: settings.aiModelVersion,
            temperature: settings.aiTemperature,
            thinkingBudget: settings.thinkingBudget,
            ollamaEndpoint: settings.ollamaEndpoint,
            hybridExecutionMode,
            onRules: () => { dispatch(setReplyOrigin('rules')); },
            onMadeBy: (madeBy) => { dispatch(setReplyMadeBy(madeBy)); },
            theories: allTheories,
            offlineContextId: activeContextId,
            recentUserTurns: messages.slice(-8).filter(({ role }) => role === 'user').map(({ text }) => text),
          },
          buildContextBrief(activeContextId, language),
          controller.signal
        );
        
        for await (const chunk of stream) {
            if (controller.signal.aborted) break;
            fullResponse += chunk;
            answered ||= Boolean(chunk.trim());
            dispatch(updateLastChatMessage(fullResponse));
        }
    } catch (err) { 
        if (!controller.signal.aborted) {
            fullResponse = resolveStreamResponseOnError(
              fullResponse,
              err,
              language,
              settings.aiProvider || 'gemini'
            );
            dispatch(updateLastChatMessage(fullResponse));
        }
    } finally {
        policySignal.removeEventListener('abort', cancelForPolicy);
        if (abortControllerRef.current === controller) {
        const stoppedNote = t('chat.stoppedNote');
        const stoppedText = fullResponse.trim() ? `${fullResponse.trimEnd()}\n\n${stoppedNote}` : stoppedNote;
        const finalSource = controller.signal.aborted ? stoppedText : fullResponse;
        const { text: cleanText, verdict } = buildChatFinalizePayload(finalSource);
        dispatch(finalizeLastChatMessage({ text: cleanText, verdict, origin: answered ? undefined : 'system' }));
        if (!controller.signal.aborted) playSound('receive', settings.soundEnabled);
        dispatch(setChatThinking(false));
        abortControllerRef.current = null;
        }
    }
    }, [loading, messages, language, settings.aiProvider, settings.aiModelVersion, settings.aiTemperature, settings.thinkingBudget, settings.ollamaEndpoint, settings.soundEnabled, allTheories, dispatch, activeContextId, t]);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void sendMessage(); } };
  
  const handleReset = () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      stopLiveSession();
      clearKeyNotice();
      dispatch(clearChat()); 
      resetChatSessionsForProvider(settings.aiProvider || 'gemini');
  };

  const handleSaveSession = async () => {
    const saved = conversation(messages);
    if (saved.length <= 1) return;
    try { 
        await dbService.saveChat({ 
            id: 'chat_' + Date.now(), 
            title: saved.find((m: Message) => m.role === 'user')?.text.substring(0, 30) + '...' || 'Session', 
            timestamp: Date.now(), 
            messages: saved 
        }); 
        showToast(t('chat.sessionSaved', { defaultValue: 'Session archived.' }), 'success'); 
    } catch (e) { console.error(e); showToast(t('chat.sessionSaveFailed', { defaultValue: 'Save failed.' }), 'error'); }
  };

  // Localized Quick Action Prompts
  const quickActions = [
      { label: t('chat.quickActions.factCheck'), prompt: t('chat.quickActions.factCheckPrompt') },
      { label: t('chat.quickActions.fallacies'), prompt: t('chat.quickActions.fallaciesPrompt') },
      { label: t('chat.quickActions.sources'), prompt: t('chat.quickActions.sourcesPrompt') }
  ];

  const triggerQuickAction = (prompt: string) => { void sendMessage(prompt); };
  const activeProvider = settings.aiProvider || 'gemini';

  return { 
      messages, input, 
      handleInputChange: (val: string) => dispatch(setChatInput(val)), 
      loading, activeProvider, ollamaEndpoint: settings.ollamaEndpoint,
      hybridExecutionMode: settings.hybridExecutionMode,
      sendMessage, sendWithoutAI, keyNotice, handleStop, handleKeyDown, handleReset, handleSaveSession, 
      chatContainerRef, t, 
      activeContextId,
      mode, liveStatus, liveState, voiceAvailable, startLiveSession, stopLiveSession,
      quickActions, triggerQuickAction
  };
};

// --- COMPONENTS ---

const ChatHeader: React.FC<{ status: string, mode: string, contextId: string | null }> = ({ status, mode, contextId }) => {
    const { handleSaveSession, handleReset, messages, input, loading, t } = useContext(ChatContext)!;
    const exported = conversation(messages);
    const canExport = exported.length > 1 && !loading;
    const hasDraftOrMessages = messages.length > 0 || input.trim().length > 0;
    const hasResettableState = hasDraftOrMessages || Boolean(contextId);
    const canReset = !loading && hasResettableState;
    
    const handleExportPDF = async () => {
        if (!canExport) return;
        try {
            await exportChatPDF(
                exported.map(({ role, text, timestamp, origin, madeBy }) => ({ role, text, timestamp, origin, madeBy })),
                contextId ? `Debunk Session · ${contextId}` : 'Debunk Chat Session'
            );
        } catch (e) { console.error('PDF export failed:', e); }
    };

  return (
    <PageHeader 
        title={t('chat.headerTitle')}
        subtitle={contextId ? `${t('chat.contextPrefix')}: ${contextId.toUpperCase()} // ${t('chat.active')}` : t('chat.subtitleForensic')}
        icon={Cpu} 
        status={mode === 'LIVE' ? status : undefined}
        actions={
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canExport}
                    onClick={handleExportPDF}
                    icon={<FileDown size={16} aria-hidden="true" />}
                    className="border-slate-700 hover:border-purple-500"
                >
                    PDF
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canExport}
                    onClick={handleSaveSession}
                    icon={<Save size={16} aria-hidden="true" />}
                    className="border-slate-700 hover:border-accent-cyan"
                >
                    {t('chat.save')}
                </Button>
                <button
                    type="button"
                    disabled={!canReset}
                    onClick={handleReset}
                    className="text-slate-400 hover:text-red-400 disabled:opacity-40 disabled:pointer-events-none transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-slate-900 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
                    aria-label={t('chat.reset')}
                >
                    <Trash2 size={18} aria-hidden="true" />
                </button>
            </div>
        } 
    />
  );
};

// --- MAIN UI ---

const ChatContext = createContext<ReturnType<typeof useDebunkChatLogic> | undefined>(undefined);

/** The rules can answer a written question, but there is no voice mode without AI. */
const ChatKeyNotice: React.FC = () => {
    const { input, keyNotice, sendWithoutAI } = useContext(ChatContext)!;
    if (!keyNotice) return null;
    const canAnswerByRules = keyNotice.task === 'debunkChat' && Boolean(input.trim());
    return <NoKeyNotice provider={keyNotice.provider} onWithoutAI={canAnswerByRules ? sendWithoutAI : undefined} />;
};

const ChatLog: React.FC = () => {
    const { messages, loading, keyNotice, triggerQuickAction, chatContainerRef, t } = useContext(ChatContext)!;
    const isEmpty = messages.length === 0;
    const isIdle = !loading && !keyNotice;

    return (
        <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto outline-none p-4 md:p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-800"
            role="log"
            tabIndex={-1}
            data-focus-home
            aria-live="polite"
            aria-label={t('chat.messageLog')}
        >
            {isEmpty && isIdle && <ChatEmptyState onSelectStarter={triggerQuickAction} />}
            {messages.map((msg: Message, index: number) => (
                <TextMessageBubble key={index} msg={msg} />
            ))}
            {loading && messages.at(-1)?.role === 'user' && <ChatSkeleton />}
            <ChatKeyNotice />
        </div>
    );
};

export const DebunkChat: React.FC = () => {
    const logic = useDebunkChatLogic();
    const {
      messages, input, handleInputChange, handleKeyDown, sendMessage, handleStop,
      loading, activeProvider, ollamaEndpoint, hybridExecutionMode, mode, liveStatus, liveState,
      voiceAvailable, startLiveSession, stopLiveSession, activeContextId,
      quickActions, triggerQuickAction
    } = logic;

    const showQuickActions = messages.length > 0 && !loading;

    return (
    <ChatContext.Provider value={logic}>
        <PageFrame>
            <ChatHeader status={liveStatus} mode={mode} contextId={activeContextId} />
            
            <div className="h-[calc(100dvh_-_350px_-_env(safe-area-inset-bottom))] md:h-[calc(100dvh-210px)] min-h-[300px] md:min-h-[540px] flex flex-col bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl relative">
                {mode === 'LIVE' && (
                    <ChatLiveOverlay
                        liveStatus={liveStatus}
                        liveState={liveState}
                        loading={loading}
                        onTerminate={stopLiveSession}
                    />
                )}

                <div className="flex-1 flex flex-col relative z-10 texture-weave min-h-0">
                    <ChatProviderBar
                      provider={activeProvider}
                      ollamaEndpoint={ollamaEndpoint}
                      hybridExecutionMode={hybridExecutionMode}
                    />

                    <ChatLog />

                    {showQuickActions && (
                        <ChatQuickActions actions={quickActions} onTrigger={triggerQuickAction} />
                    )}

                    <ChatComposer
                        input={input}
                        loading={loading}
                        isLive={mode === 'LIVE'}
                        voiceAvailable={voiceAvailable}
                        onInputChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        onSend={() => { void sendMessage(); }}
                        onStop={handleStop}
                        onStartLive={startLiveSession}
                    />
                </div>
            </div>
        </PageFrame>
    </ChatContext.Provider>
    );
};

export default DebunkChat;
