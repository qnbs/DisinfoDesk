import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, RefreshCw, Send, Settings as SettingsIcon, StopCircle, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PROVIDER_NAMES } from '../../config/providerNames';
import { planForTask } from '../../services/hybrid/executionAccess';
import { classifyEndpointLocality } from '../../services/hybrid/executionPlan';
import type { HybridExecutionMode } from '../../services/hybrid/types';
import type { AIProvider } from '../../types';
import { Button } from '../ui/Common';

type ProviderLocality = 'browser' | 'loopback' | 'remote' | 'cloud' | 'invalid';

function classifyProviderLocality(provider: AIProvider, endpoint?: string): ProviderLocality {
  if (provider === 'chrome') return 'browser';
  if (provider !== 'ollama') return 'cloud';
  const locality = classifyEndpointLocality(endpoint);
  if (locality === 'invalid') return 'invalid';
  return locality === 'loopback' ? 'loopback' : 'remote';
}

const LOCALITY_STYLES: Record<ProviderLocality, { badgeClass: string; labelKey: string; hintKey?: string }> = {
  browser: {
    badgeClass: 'border-green-500/40 bg-green-950/30 text-green-400',
    labelKey: 'chat.browserProvider',
    hintKey: 'chat.browserProviderHint',
  },
  loopback: {
    badgeClass: 'border-yellow-500/40 bg-yellow-950/30 text-yellow-400',
    labelKey: 'chat.loopbackProvider',
    hintKey: 'settings.ollamaLocality.loopback',
  },
  remote: {
    badgeClass: 'border-yellow-500/40 bg-yellow-950/30 text-yellow-400',
    labelKey: 'chat.remoteProvider',
  },
  invalid: {
    badgeClass: 'border-red-500/40 text-red-300',
    labelKey: 'settings.ollamaLocality.invalid',
  },
  cloud: {
    badgeClass: 'border-accent-cyan/40 bg-slate-950 text-accent-cyan',
    labelKey: 'chat.cloudProvider',
  },
};

export const ChatProviderBar: React.FC<{
  provider: AIProvider;
  ollamaEndpoint?: string;
  hybridExecutionMode?: HybridExecutionMode;
}> = ({
  provider,
  ollamaEndpoint,
  hybridExecutionMode = 'selected-provider',
}) => {
  const { t } = useTranslation();
  const locality = classifyProviderLocality(provider, ollamaEndpoint);
  const { badgeClass, labelKey, hintKey } = LOCALITY_STYLES[locality];
  const providerLabel = PROVIDER_NAMES[provider] ?? provider;
  const showModeBadge = hybridExecutionMode !== 'selected-provider';
  const chatPlan = planForTask('debunkChat', { provider, ollamaEndpoint, hybridExecutionMode }, true);

  return (
    <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-900/70 flex items-center justify-between gap-2 text-[11px] font-mono">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="text-slate-400 uppercase tracking-wider shrink-0">{t('chat.activeProvider')}:</span>
        <span className="text-white font-semibold truncate">{providerLabel}</span>
        <span
          className={`px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider border ${badgeClass}`}
          title={hintKey ? t(hintKey) : undefined}
        >
          {t(labelKey)}
          {hintKey && <span className="sr-only">. {t(hintKey)}</span>}
        </span>
        {showModeBadge && (
          <span className="px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider border border-emerald-500/40 bg-emerald-950/30 text-emerald-300">
            {t(`settings.hybridMode.options.${hybridExecutionMode}.label`)}
            {chatPlan.primary === 'heuristic' && <> · {t('chat.deterministicAssistant')}</>}
          </span>
        )}
      </div>
      <Link
        to="/settings"
        aria-label={t('chat.configureProvider')}
        className="inline-flex items-center gap-1.5 text-slate-300 hover:text-accent-cyan transition-colors shrink-0 rounded px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
      >
        <SettingsIcon size={12} aria-hidden="true" />
        <span className="hidden sm:inline">{t('chat.configureProvider')}</span>
      </Link>
    </div>
  );
};

interface QuickAction {
  label: string;
  prompt: string;
}

export const ChatQuickActions: React.FC<{
  actions: QuickAction[];
  onTrigger: (prompt: string) => void;
}> = ({ actions, onTrigger }) => (
  <div className="px-4 py-2 flex gap-2 overflow-x-auto scrollbar-hide border-t border-slate-800/50 bg-slate-900/30 backdrop-blur-sm">
    {actions.map((action, i) => (
      <button
        key={i}
        type="button"
        onClick={() => onTrigger(action.prompt)}
        className="shrink-0 px-3 py-2.5 rounded-full border border-slate-700 bg-slate-800/50 text-[10px] font-bold uppercase text-slate-300 hover:text-accent-cyan hover:border-accent-cyan/50 transition-all whitespace-nowrap flex items-center gap-1 hover:bg-slate-800 hover:shadow-[0_0_10px_rgba(6,182,212,0.1)] min-h-[44px] outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
      >
        <Zap size={10} aria-hidden="true" /> {action.label}
      </button>
    ))}
  </div>
);

interface ChatComposerProps {
  input: string;
  loading: boolean;
  isLive: boolean;
  voiceAvailable: boolean;
  onInputChange: (val: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onSend: () => void;
  onStop: () => void;
  onStartLive: () => void;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  input,
  loading,
  isLive,
  voiceAvailable,
  onInputChange,
  onKeyDown,
  onSend,
  onStop,
  onStartLive,
}) => {
  const { t } = useTranslation();
  const radioMotion = isLive ? 'animate-pulse motion-reduce:animate-none' : '';

  return (
    <div className="p-3 md:p-4 bg-slate-900/80 backdrop-blur-xl border-t border-slate-800/50 relative shadow-elevation-2">
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-slate-700/30 to-transparent pointer-events-none"
      />
      {voiceAvailable ? (
        <p id="chat-voice-destination" className="sr-only">{t('chat.voiceDestination')}</p>
      ) : (
        <p id="chat-voice-unavailable" className="mb-2 text-xs text-slate-400">{t('chat.voiceUnavailable')}</p>
      )}
      <div className="flex gap-2 md:gap-3 items-end max-w-5xl mx-auto">
        <Button
          type="button"
          disabled={loading || !voiceAvailable}
          aria-describedby={!voiceAvailable ? 'chat-voice-unavailable' : 'chat-voice-destination'}
          onClick={onStartLive}
          aria-label={t('chat.voice')}
          className="bg-red-500/10 border-red-500/50 text-red-500 hover:bg-red-500 hover:text-white h-[50px] w-[50px] flex items-center justify-center p-0 rounded-lg shrink-0 transition-all hover:shadow-[0_0_15px_rgba(239,68,68,0.4)]"
          title={t('chat.voice')}
        >
          <Radio size={22} aria-hidden="true" className={radioMotion} />
        </Button>

        <div className="relative flex-1 group">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-accent-cyan/5 rounded-lg opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none"
          />
          <input
            type="text"
            id="chat-input-field"
            aria-label={t('a11y.chatInput', { defaultValue: t('chat.placeholder') })}
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t('chat.placeholder')}
            disabled={loading}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-4 pr-12 py-3.5 text-sm focus:outline-none focus:border-accent-cyan text-white shadow-inner font-mono transition-all placeholder-slate-400 h-[50px]"
            autoComplete="off"
          />
          {loading && (
            <div aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2">
              <RefreshCw size={16} className="text-accent-cyan animate-spin motion-reduce:animate-none" />
            </div>
          )}
        </div>

        {loading ? (
          <Button
            type="button"
            variant="danger"
            onClick={onStop}
            aria-label={t('chat.stop')}
            title={t('chat.stop')}
            className="h-[50px] w-[50px] p-0 flex items-center justify-center rounded-lg shrink-0"
          >
            <StopCircle size={22} aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="button"
            onClick={onSend}
            disabled={!input.trim()}
            aria-label={t('chat.send')}
            title={t('chat.send')}
            className="appearance-cyan-control appearance-cyan-send-control h-[50px] w-[50px] p-0 flex items-center justify-center rounded-lg bg-accent-cyan hover:bg-cyan-400 shrink-0 shadow-neon-cyan"
          >
            <Send size={22} aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
};
