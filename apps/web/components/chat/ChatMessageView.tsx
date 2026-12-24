import React, { useEffect, useRef, useState } from 'react';
import { Bot, Check, Copy, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BOLD_MARKUP } from '../../utils/chatConversation';
import type { Message } from '../../types';
import { useAppSelector } from '../../store/hooks';
import { MadeByNote } from '../ui/MadeByNote';
import { AIDisclaimer, Badge } from '../ui/Common';

export const ChatSkeleton: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-start animate-fade-in-up motion-reduce:animate-none" role="status" aria-label={t('chat.thinking')}>
      <div className="flex items-center gap-2 mb-1 opacity-70">
        <span className="text-[10px] font-mono uppercase tracking-widest text-accent-purple">DR_VERITAS_AI</span>
      </div>
      <div className="relative max-w-[80%] rounded-sm p-4 border-l-2 bg-[var(--dd-color-glass)] backdrop-blur-md border-l-accent-purple shadow-lg space-y-3">
        <div className="h-3 w-3/4 rounded shimmer-loading" />
        <div className="h-3 w-full rounded shimmer-loading" style={{ animationDelay: '150ms' }} />
        <div className="h-3 w-5/6 rounded shimmer-loading" style={{ animationDelay: '300ms' }} />
        <div className="h-3 w-2/3 rounded shimmer-loading" style={{ animationDelay: '450ms' }} />
        <div className="flex items-center gap-1.5 pt-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-accent-purple animate-pulse motion-reduce:animate-none" />
          <span className="w-1.5 h-1.5 rounded-full bg-accent-purple animate-pulse motion-reduce:animate-none" style={{ animationDelay: '200ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-accent-purple animate-pulse motion-reduce:animate-none" style={{ animationDelay: '400ms' }} />
          <span className="text-[9px] font-mono text-accent-purple/80 ml-1 uppercase tracking-widest">{t('chat.analyzing')}</span>
        </div>
      </div>
    </div>
  );
};

/** Models and rules mark headings with `**`; shown as bold type instead of as asterisks. */
const withBold = (text: string): React.ReactNode[] =>
  text.split(BOLD_MARKUP).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

const TypewriterText: React.FC<{ text: string; isStreaming: boolean }> = React.memo(({ text, isStreaming }) => {
  const reducedMotion = useAppSelector((s) => s.settings.config.reducedMotion);
  const [displayLen, setDisplayLen] = useState(0);
  const prevTextRef = useRef(text);

  useEffect(() => {
    const shouldAnimate = text.length > prevTextRef.current.length && !reducedMotion;
    if (shouldAnimate && isStreaming) {
      const start = prevTextRef.current.length;
      setDisplayLen(start);
      let i = start;
      const timer = setInterval(() => {
        i += 2;
        if (i >= text.length) {
          i = text.length;
          clearInterval(timer);
        }
        setDisplayLen(i);
      }, 12);
      prevTextRef.current = text;
      return () => clearInterval(timer);
    }
    setDisplayLen(text.length);
    prevTextRef.current = text;
  }, [text, isStreaming, reducedMotion]);

  const shown = reducedMotion ? text : text.slice(0, displayLen);

  return (
    <span className="whitespace-pre-wrap font-sans">
      {withBold(shown)}
      {isStreaming && (
        <span
          aria-hidden="true"
          className="inline-block w-[2px] h-[1.1em] bg-accent-purple ml-0.5 align-middle animate-pulse motion-reduce:animate-none"
        />
      )}
    </span>
  );
});
TypewriterText.displayName = 'TypewriterText';

const VERDICT_TONE: Record<string, string> = {
  TRUE: 'border-green-500 text-green-500 bg-green-950/30',
  FALSE: 'border-red-500 text-red-500 bg-red-950/30',
};

const AUTHOR = { user: 'AGENT_01', model: 'DR_VERITAS_AI', rules: 'DR_VERITAS_OFFLINE', system: 'SYSTEM' } as const;

const MessageMetaHeader: React.FC<{
  author: keyof typeof AUTHOR;
  timestamp?: number;
  canCopy: boolean;
  copied: boolean;
  onCopy: () => void;
}> = ({ author, timestamp, canCopy, copied, onCopy }) => {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 mb-1 opacity-70">
      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
        {AUTHOR[author]}
      </span>
      <span className="text-[9px] text-slate-400 font-mono">
        {timestamp ? new Date(timestamp).toLocaleTimeString() : '--:--:--'}
      </span>
      {canCopy && (
        <button
          type="button"
          onClick={onCopy}
          aria-label={copied ? t('chat.copied') : t('chat.copyAnswer')}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-slate-400 hover:text-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none transition-colors"
        >
          {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
          <span>{copied ? t('chat.copied') : t('chat.copyAnswer')}</span>
        </button>
      )}
    </div>
  );
};

const MessageVerdictStamp: React.FC<{ verdict: string }> = ({ verdict }) => {
  const { t } = useTranslation();
  const tone = VERDICT_TONE[verdict] ?? 'border-yellow-500 text-yellow-500 bg-yellow-950/30';
  return (
    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
      <div className="text-xs text-slate-300">{t('chat.verdictNote')}</div>
      <Badge label={t(`chat.verdicts.${verdict}`)} className={`text-xs font-black tracking-widest border-2 ${tone}`} />
    </div>
  );
};

const BUBBLE_TONE = {
  user: {
    align: 'items-end',
    box: 'bg-slate-900/50 backdrop-blur-sm border-l-accent-cyan text-slate-200',
    corner: '-right-1 border-r-2 border-t-2 border-accent-cyan',
  },
  model: {
    align: 'items-start',
    box: 'bg-[var(--dd-color-glass)] backdrop-blur-md border-l-accent-purple text-slate-300 shadow-lg',
    corner: '-left-1 border-l-2 border-t-2 border-accent-purple',
  },
  rules: {
    align: 'items-start',
    box: 'bg-[var(--dd-color-glass)] backdrop-blur-md border-l-accent-cyan text-slate-300 shadow-lg',
    corner: '-left-1 border-l-2 border-t-2 border-accent-cyan',
  },
  system: {
    align: 'items-start',
    box: 'bg-slate-900/50 border-l-amber-400 text-amber-200',
    corner: '-left-1 border-l-2 border-t-2 border-amber-400',
  },
} as const;

/** Says how an answer came about. A message of the app is no answer and needs no such note. */
const AuthorNote: React.FC<{ author: keyof typeof AUTHOR }> = ({ author }) => {
  const { t } = useTranslation();
  if (author === 'model') return <AIDisclaimer compact />;
  return author === 'rules' ? <p className="mt-3 text-xs text-slate-400">{t('services.hybrid.assistantLimitation')}</p> : null;
};

export const TextMessageBubble: React.FC<{ msg: Message }> = ({ msg }) => {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === 'user';
  const author = isUser ? 'user' : msg.origin ?? 'model';
  const hasFinishedText = !msg.isStreaming && msg.text.trim().length > 0;
  const canCopy = hasFinishedText && (author === 'model' || author === 'rules');
  const tone = BUBBLE_TONE[author];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable in restricted contexts; fail quietly.
    }
  };

  return (
    <div className={`flex flex-col ${tone.align} animate-fade-in-up motion-reduce:animate-none`}>
      <MessageMetaHeader
        author={author}
        timestamp={msg.timestamp}
        canCopy={canCopy}
        copied={copied}
        onCopy={() => { void handleCopy(); }}
      />
      <div className={`relative max-w-[90%] md:max-w-[80%] rounded-sm p-4 text-sm leading-relaxed border-l-2 ${tone.box}`}>
        <div aria-hidden="true" className={`absolute -top-1 ${tone.corner} w-2 h-2`} />
        {isUser ? (
          <div className="whitespace-pre-wrap font-sans">{msg.text}</div>
        ) : (
          <TypewriterText text={msg.text} isStreaming={!!msg.isStreaming} />
        )}
        {msg.verdict && <MessageVerdictStamp verdict={msg.verdict} />}
        {author === 'model' && <MadeByNote madeBy={msg.madeBy} className="mt-3 text-slate-400" />}
        <AuthorNote author={author} />
      </div>
    </div>
  );
};

interface StarterPrompt {
  id: string;
  label: string;
  prompt: string;
}

export const ChatEmptyState: React.FC<{ onSelectStarter: (prompt: string) => void }> = ({ onSelectStarter }) => {
  const { t } = useTranslation();
  const starters: StarterPrompt[] = [
    { id: 'fallacy', label: t('chat.starters.fallacy.label'), prompt: t('chat.starters.fallacy.prompt') },
    { id: 'verify', label: t('chat.starters.verify.label'), prompt: t('chat.starters.verify.prompt') },
    { id: 'framing', label: t('chat.starters.framing.label'), prompt: t('chat.starters.framing.prompt') },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-full py-6 animate-fade-in motion-reduce:animate-none">
      <div className="relative mb-6 group">
        <div aria-hidden="true" className="absolute inset-0 bg-accent-cyan/5 blur-3xl rounded-full scale-150 group-hover:bg-accent-cyan/10 transition-all duration-1000" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-accent-cyan/5 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
        <div className="relative p-6 md:p-8 bg-slate-900/40 backdrop-blur-xl border border-slate-800/50 rounded-2xl shadow-2xl transition-all duration-700 group-hover:border-accent-cyan/20 group-hover:shadow-[0_0_40px_rgba(6,182,212,0.08)]">
          <Bot size={44} aria-hidden="true" className="text-accent-cyan opacity-80 group-hover:opacity-100 transition-opacity duration-700" />
        </div>
      </div>
      <h2 className="text-base font-bold text-white/90 mb-1.5 font-display uppercase tracking-[0.15em]">
        {t('chat.live.secureLineReady')}
      </h2>
      <p className="text-slate-400 text-xs font-mono uppercase tracking-widest text-center max-w-xs leading-relaxed mb-6">
        {t('chat.live.waitingForInput')}
      </p>

      <div className="w-full max-w-xl space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 text-center">
          {t('chat.startersTitle')}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {starters.map((starter) => (
            <button
              key={starter.id}
              type="button"
              onClick={() => onSelectStarter(starter.prompt)}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900/70 text-xs text-slate-200 hover:text-accent-cyan hover:border-accent-cyan/50 hover:bg-slate-900 transition-colors flex items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              <Sparkles size={13} aria-hidden="true" className="text-accent-cyan shrink-0" />
              <span>{starter.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
