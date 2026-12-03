
import React, {
  useState, useRef, useEffect, useCallback, createContext, useContext
} from 'react';
import { connectLiveSession, base64ToUint8Array } from '../services/geminiService';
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
import { Message } from '../types';
import { PageHeader, PageFrame, Button } from './ui/Common';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  setChatInput, setChatThinking, addChatMessage, updateLastChatMessage, finalizeLastChatMessage, clearChat
} from '../store/slices/uiSlice';
import { selectAllTheories } from '../store/slices/theoriesSlice';
import { useToast } from '../contexts/ToastContext';
import { playSound } from '../utils/microInteractions';
import { ChatEmptyState, ChatSkeleton, TextMessageBubble } from './chat/ChatMessageView';
import { ChatLiveOverlay } from './chat/ChatLiveOverlay';
import { ChatComposer, ChatProviderBar, ChatQuickActions } from './chat/ChatComposer';
// LiveSession type is not exported in current @google/genai version; use inline type
type LiveSession = { sendRealtimeInput: (data: unknown[]) => void; close: () => void };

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

const useDebunkChatLogic = () => {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const { settings } = useSettings();
  const dispatch = useAppDispatch();
  const { showToast } = useToast();
  
  const messages = useAppSelector(state => state.ui.chat.messages);
  const input = useAppSelector(state => state.ui.chat.input);
  const loading = useAppSelector(state => state.ui.chat.isThinking);
  const activeContextId = useAppSelector(state => state.ui.chat.activeContextId);
  const allTheories = useAppSelector(state => (state.theories ? selectAllTheories(state) : undefined));
  
  // LIVE MODE STATE
  const [mode, setMode] = useState<'TEXT' | 'LIVE'>('TEXT');
  const [liveStatus, setLiveStatus] = useState<'IDLE' | 'CONNECTING' | 'CONNECTED'>('IDLE');
  const [liveState, setLiveState] = useState<'LISTENING' | 'SPEAKING' | 'IDLE'>('IDLE');
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const liveSessionRef = useRef<LiveSession | null>(null);
  
  // Audio Context Refs for Live Mode
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Cleanup
  useEffect(() => {
    return () => {
      stopLiveSession();
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  // Scroll to bottom on new message (Internal Container only)
  useEffect(() => {
      if (chatContainerRef.current) {
          // Use scrollTop instead of scrollIntoView to prevent page jumps
          const container = chatContainerRef.current;
          container.scrollTo({
              top: container.scrollHeight,
              behavior: 'smooth'
          });
      }
  }, [messages, loading]);

  // --- LIVE MODE HANDLERS ---

  const initAudioContext = () => {
      if (!audioContextRef.current) {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!AudioCtx) return;
          audioContextRef.current = new AudioCtx({ sampleRate: 24000 });
      }
  };

  const playAudioChunk = async (base64Data: string) => {
      if (!audioContextRef.current) return;
      
      // Critical fix: Ensure context is running (browsers suspend it by default until interaction)
      if (audioContextRef.current.state === 'suspended') {
          await audioContextRef.current.resume();
      }
      
      try {
          const arrayBuffer = base64ToUint8Array(base64Data).buffer;
          const dataInt16 = new Int16Array(arrayBuffer);
          const float32 = new Float32Array(dataInt16.length);
          for(let i=0; i<dataInt16.length; i++) {
              float32[i] = dataInt16[i] / 32768;
          }

          const buffer = audioContextRef.current.createBuffer(1, float32.length, 24000);
          buffer.copyToChannel(float32, 0);

          const source = audioContextRef.current.createBufferSource();
          source.buffer = buffer;
          source.connect(audioContextRef.current.destination);
          
          const now = audioContextRef.current.currentTime;
          const start = Math.max(now, nextStartTimeRef.current);
          source.start(start);
          nextStartTimeRef.current = start + buffer.duration;
          
          setLiveState('SPEAKING');
          source.onended = () => {
              if (audioContextRef.current && audioContextRef.current.currentTime >= nextStartTimeRef.current - 0.1) {
                  setLiveState('IDLE');
              }
          };

      } catch (e) {
          console.error("Audio Decode Error", e);
      }
  };

  const startLiveSession = async () => {
      setMode('LIVE');
      setLiveStatus('CONNECTING');
      initAudioContext();

      // Ensure AudioContext is active immediately on user interaction
      if (audioContextRef.current?.state === 'suspended') {
          await audioContextRef.current.resume();
      }

      try {
          streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
          
          const session = await connectLiveSession(
              (audio) => playAudioChunk(audio),
              () => stopLiveSession(),
              language,
              buildContextBrief(activeContextId, language)
          );
          liveSessionRef.current = session;
          
          // Audio Input Setup
          const ctx = new AudioContext({ sampleRate: 16000 });
          const source = ctx.createMediaStreamSource(streamRef.current);
          processorRef.current = ctx.createScriptProcessor(4096, 1, 1);
          
          processorRef.current.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              // Basic VAD (Voice Activity Detection) visual trigger
              let sum = 0;
              for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
              const rms = Math.sqrt(sum / inputData.length);
              if (rms > 0.02 && liveState !== 'SPEAKING') setLiveState('LISTENING');
              else if (liveState === 'LISTENING' && rms < 0.01) setLiveState('IDLE');

              const pcm16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) pcm16[i] = inputData[i] * 0x7FFF;
              const blob = new Blob([pcm16.buffer], { type: 'audio/pcm' });
              
              const reader = new FileReader();
              reader.onload = () => {
                  const b64 = (reader.result as string).split(',')[1];
                  if (liveSessionRef.current) {
                      liveSessionRef.current.sendRealtimeInput([{ inlineData: { mimeType: "audio/pcm;rate=16000", data: b64 }}]);
                  }
              };
              reader.readAsDataURL(blob);
          };

          source.connect(processorRef.current);
          processorRef.current.connect(ctx.destination);
          setLiveStatus('CONNECTED');

      } catch (e) {
          console.error("Live Init Failed", e);
          setMode('TEXT');
          showToast(t('chat.micDenied', { defaultValue: 'Microphone access denied.' }), 'error');
      }
  };

  function stopLiveSession() {
      // 1. Immediate local state cleanup
      const session = liveSessionRef.current;
      liveSessionRef.current = null; // Prevent re-entrancy loops

      // 2. Close session if active
      if (session) {
          try {
              session.close();
          } catch (e) {
              console.warn("Error closing live session:", e);
          }
      }

      // 3. Release Media Resources
      if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
      }
      if (processorRef.current) {
          processorRef.current.disconnect();
          processorRef.current = null;
      }

      // 4. UI Reset
      setLiveStatus('IDLE');
      setLiveState('IDLE');
      setMode('TEXT');
  }

  // --- TEXT MODE LOGIC ---

  const handleSend = useCallback(async (manualMsg?: string) => {
    const textToSend = manualMsg || input;
    if (!textToSend.trim() || loading) return;

    playSound('send', settings.soundEnabled);

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    dispatch(setChatInput(''));
    dispatch(addChatMessage({ role: 'user', text: textToSend }));
    dispatch(setChatThinking(true));
    dispatch(addChatMessage({ role: 'model', text: '', isStreaming: true }));

    const history = messages.map((m: Message) => m.text);
    let fullResponse = "";
    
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
            hybridExecutionMode: settings.hybridExecutionMode,
            theories: allTheories,
          },
          buildContextBrief(activeContextId, language),
          controller.signal
        );
        
        for await (const chunk of stream) {
            if (controller.signal.aborted) break;
            fullResponse += chunk;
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
        const stoppedNote = t('chat.stoppedNote');
        const stoppedText = fullResponse.trim() ? `${fullResponse.trimEnd()}\n\n${stoppedNote}` : stoppedNote;
        const finalSource = controller.signal.aborted ? stoppedText : fullResponse;
        const { text: cleanText, verdict } = buildChatFinalizePayload(finalSource);
        dispatch(finalizeLastChatMessage({ text: cleanText, verdict }));
        if (!controller.signal.aborted) playSound('receive', settings.soundEnabled);
        dispatch(setChatThinking(false));
        if (abortControllerRef.current === controller) abortControllerRef.current = null;
    }
    }, [input, loading, messages, language, settings.aiProvider, settings.aiModelVersion, settings.aiTemperature, settings.thinkingBudget, settings.ollamaEndpoint, settings.hybridExecutionMode, settings.soundEnabled, allTheories, dispatch, activeContextId, t]);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void handleSend(); } };
  
  const handleReset = useCallback(() => { 
      if (abortControllerRef.current) abortControllerRef.current.abort();
      dispatch(clearChat()); 
      resetChatSessionsForProvider(settings.aiProvider || 'gemini');
  }, [dispatch, settings.aiProvider]);

  const handleSaveSession = async () => {
    if (messages.length <= 1) return;
    try { 
        await dbService.saveChat({ 
            id: 'chat_' + Date.now(), 
            title: messages.find((m: Message) => m.role === 'user')?.text.substring(0, 30) + '...' || 'Session', 
            timestamp: Date.now(), 
            messages 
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

  const triggerQuickAction = (prompt: string) => { void handleSend(prompt); };
  const activeProvider = settings.aiProvider || 'gemini';

  return { 
      messages, input, 
      handleInputChange: (val: string) => dispatch(setChatInput(val)), 
      loading, activeProvider, ollamaEndpoint: settings.ollamaEndpoint,
      hybridExecutionMode: settings.hybridExecutionMode,
      handleSend, handleStop, handleKeyDown, handleReset, handleSaveSession, 
      chatContainerRef, t, 
      activeContextId,
      mode, liveStatus, liveState, startLiveSession, stopLiveSession,
      quickActions, triggerQuickAction
  };
};

// --- COMPONENTS ---

const ChatHeader: React.FC<{ status: string, mode: string, contextId: string | null }> = ({ status, mode, contextId }) => {
    const { handleSaveSession, handleReset, messages, input, loading, t } = useContext(ChatContext)!;
    const canExport = messages.length > 1 && !loading;
    const hasDraftOrMessages = messages.length > 0 || input.trim().length > 0;
    const hasResettableState = hasDraftOrMessages || Boolean(contextId);
    const canReset = !loading && hasResettableState;
    
    const handleExportPDF = async () => {
        if (!canExport) return;
        try {
            await exportChatPDF(
                messages.map((m: Message) => ({ role: m.role, text: m.text, timestamp: m.timestamp })),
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

export const DebunkChat: React.FC = () => {
    const logic = useDebunkChatLogic();
    const {
      messages, input, handleInputChange, handleKeyDown, handleSend, handleStop,
      loading, activeProvider, ollamaEndpoint, hybridExecutionMode, mode, liveStatus, liveState,
      startLiveSession, stopLiveSession, t, chatContainerRef, activeContextId,
      quickActions, triggerQuickAction
    } = logic;

    const showEmptyState = messages.length === 0 && !loading;
    const lastIsUser = messages.length > 0 && messages[messages.length - 1]?.role === 'user';
    const showSkeleton = loading && lastIsUser;
    const showQuickActions = messages.length > 0 && !loading;

    return (
    <ChatContext.Provider value={logic}>
        <PageFrame>
            <ChatHeader status={liveStatus} mode={mode} contextId={activeContextId} />
            
            <div className="h-[calc(100dvh-260px)] md:h-[calc(100dvh-210px)] min-h-[360px] md:min-h-[540px] flex flex-col bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl relative">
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

                    <div 
                        ref={chatContainerRef}
                        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-800"
                        role="log"
                        aria-live="polite"
                        aria-label={t('chat.messageLog')}
                    >
                        {showEmptyState && <ChatEmptyState onSelectStarter={triggerQuickAction} />}
                        {messages.map((msg: Message, index: number) => (
                            <TextMessageBubble key={index} msg={msg} />
                        ))}
                        {showSkeleton && <ChatSkeleton />}
                    </div>

                    {showQuickActions && (
                        <ChatQuickActions actions={quickActions} onTrigger={triggerQuickAction} />
                    )}

                    <ChatComposer
                        input={input}
                        loading={loading}
                        isLive={mode === 'LIVE'}
                        onInputChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        onSend={() => { void handleSend(); }}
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
