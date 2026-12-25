import React from 'react';
import {
  Zap, Brain, Shield, Server, Waypoints, Globe, Cpu, Activity, Layers,
} from 'lucide-react';
import { ChromeBuiltInPanel } from '../ChromeBuiltInPanel';
import { OpenRouterCosts } from '../OpenRouterCosts';
import { OpenRouterPrivacy } from '../OpenRouterPrivacy';
import { MODE_HEADING_ID } from '../OpenRouterDialog';
import { OpenRouterModels } from '../OpenRouterModels';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { RangeSlider } from '../SettingsPrimitives';
import { AIProvider } from '../../../types';
import { acceptsEffort, getDefaultModel, resolveModel } from '../../../config/aiModels';
import { HYBRID_EXECUTION_MODES, type EndpointLocality, type HybridExecutionMode } from '../../../services/hybrid/types';
import { classifyEndpointLocality } from '../../../services/hybrid/executionPlan';
import { EffortPicker } from '../EffortPicker';
import { ModelPicker } from '../ModelPicker';

const LOCALITY_STYLES: Readonly<Record<EndpointLocality, string>> = {
  loopback: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  'lan-or-remote': 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  invalid: 'border-red-500/40 bg-red-500/10 text-red-300',
};

const OllamaEndpointPanel: React.FC<{
  endpoint: string;
  onChange: (value: string) => void;
}> = ({ endpoint, onChange }) => {
  const { t } = useTranslation();
  const locality = classifyEndpointLocality(endpoint);
  const endpointId = React.useId();
  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2.5">
      <label htmlFor={endpointId} className="text-xs font-bold text-green-400 uppercase tracking-widest block flex items-center gap-2">
        <Server size={14} aria-hidden="true" /> {t('settings.ollamaLocality.label')}
      </label>
      <input
        type="url"
        id={endpointId}
        aria-invalid={locality === 'invalid'}
        aria-describedby={`${endpointId}-locality`}
        value={endpoint}
        onChange={(e) => onChange(e.target.value)}
        placeholder="http://localhost:11434"
        className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white placeholder:text-slate-400 font-mono focus:border-green-400 focus:ring-1 focus:ring-green-400/30 transition-colors"
      />
      <div id={`${endpointId}-locality`} className={`inline-flex items-center rounded border px-2.5 py-1 text-[11px] font-mono ${LOCALITY_STYLES[locality]}`}>
        {t(`settings.ollamaLocality.${locality}`)}
      </div>
    </div>
  );
};

const HybridModeSelector: React.FC<{
  selected: HybridExecutionMode;
  onSelect: (mode: HybridExecutionMode) => void;
}> = ({ selected, onSelect }) => {
  const { t } = useTranslation();
  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-3">
      <div className="space-y-1">
        <h2 id={MODE_HEADING_ID} tabIndex={-1} className="scroll-mt-24 rounded text-xs font-bold text-white uppercase tracking-widest flex items-center gap-2 outline-none focus:ring-2 focus:ring-accent-cyan">
          <Layers size={14} className="text-accent-cyan" aria-hidden="true" />
          {t('settings.hybridMode.title')}
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">{t('settings.hybridMode.subtitle')}</p>
        <p className="text-xs text-slate-400 leading-relaxed">{t('settings.hybridMode.configuration')}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {HYBRID_EXECUTION_MODES.map((mode) => {
          const active = selected === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(mode)}
              className={`rounded-lg border p-3 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan ${
                active
                  ? 'border-accent-cyan/60 bg-accent-cyan/10 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="text-xs font-bold font-mono">{t(`settings.hybridMode.options.${mode}.label`)}</div>
              <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                {t(`settings.hybridMode.options.${mode}.desc`)}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/** Only what the chosen model accepts; nothing to set, nothing shown. */
const GenerationParameters: React.FC<{ provider: AIProvider }> = ({ provider }) => {
  const { settings, handleUpdate } = useSettingsPage();
  const { t } = useTranslation();
  const takesTemperature = provider === 'ollama';
  const takesEffort = acceptsEffort(resolveModel(provider, settings.aiModelVersion));
  if (!takesTemperature && !takesEffort) return null;

  return (
    <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
        <Cpu size={120} />
      </div>

      <h2 className="text-xs font-bold text-white uppercase tracking-widest mb-6 flex items-center gap-2">
        <Activity size={14} className="text-accent-cyan" />{' '}
        {t('settings.labels.synapticConfiguration')}
      </h2>

      <div className="space-y-6 relative z-10">
        {takesTemperature && (
          <RangeSlider
            label={t('settings.labels.temp')}
            value={settings.aiTemperature}
            min={0}
            max={1}
            step={0.1}
            onChange={(v) => handleUpdate('aiTemperature', v)}
            format={(v) => v.toFixed(1)}
          />
        )}

        {takesEffort && (
          <EffortPicker budget={settings.thinkingBudget} onChange={(v) => handleUpdate('thinkingBudget', v)} />
        )}
      </div>
    </div>
  );
};

/** OpenRouter offers hundreds of models and needs a search; the others fit on cards. */
const ModelChoice: React.FC<{ look: React.ComponentProps<typeof ModelPicker>['look'] }> = ({ look }) => {
  const { settings, handleUpdate } = useSettingsPage();
  const { aiProvider: provider = 'gemini', aiModelVersion, ollamaEndpoint, hybridExecutionMode } = settings;
  const onSelect = (id: string) => handleUpdate('aiModelVersion', id);
  if (provider === 'openrouter') {
    return (
      <>
        <OpenRouterModels selected={aiModelVersion} onSelect={onSelect} />
        <OpenRouterPrivacy />
        <OpenRouterCosts selected={aiModelVersion} />
      </>
    );
  }
  return (
    <ModelPicker
      provider={provider}
      selected={aiModelVersion}
      look={look}
      ollamaEndpoint={ollamaEndpoint}
      hybridExecutionMode={hybridExecutionMode}
      onSelect={onSelect}
    />
  );
};

export const NeuralEngineConfig: React.FC = () => {
  const { settings, handleUpdate } = useSettingsPage();
  const { t } = useTranslation();
  const providerMeta: Record<
    AIProvider,
    { icon: React.ReactNode; color: string; label: string; border: string; bg: string }
  > = {
    gemini: {
      icon: <Zap size={18} />,
      color: 'text-accent-cyan',
      label: 'Google Gemini',
      border: 'border-accent-cyan/60',
      bg: 'bg-accent-cyan/5',
    },
    xai: {
      icon: <Brain size={18} />,
      color: 'text-orange-400',
      label: 'xAI Grok',
      border: 'border-orange-400/60',
      bg: 'bg-orange-400/5',
    },
    anthropic: {
      icon: <Shield size={18} />,
      color: 'text-amber-400',
      label: 'Anthropic Claude',
      border: 'border-amber-400/60',
      bg: 'bg-amber-400/5',
    },
    openrouter: {
      icon: <Waypoints size={18} />,
      color: 'text-violet-300',
      label: 'OpenRouter',
      border: 'border-violet-400/60',
      bg: 'bg-violet-400/5',
    },
    ollama: {
      icon: <Server size={18} />,
      color: 'text-green-400',
      label: 'Ollama (Local)',
      border: 'border-green-400/60',
      bg: 'bg-green-400/5',
    },
    chrome: {
      icon: <Globe size={18} />,
      color: 'text-sky-400',
      label: 'Chrome Built-in',
      border: 'border-sky-400/60',
      bg: 'bg-sky-400/5',
    },
  };

  const currentProvider = settings.aiProvider || 'gemini';
  const meta = providerMeta[currentProvider];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {(Object.keys(providerMeta) as AIProvider[]).map((p) => {
          const pm = providerMeta[p];
          const isActive = currentProvider === p;
          return (
            <button
              key={p}
              onClick={() => {
                handleUpdate('aiProvider', p);
                handleUpdate('aiModelVersion', getDefaultModel(p));
              }}
              className={`relative p-4 rounded-xl border text-left transition-all group ${isActive ? `bg-slate-900 ${pm.border} shadow-[0_0_15px_rgba(255,255,255,0.05)]` : 'bg-slate-950/50 border-slate-800 hover:border-slate-600'}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className={isActive ? pm.color : 'text-slate-400'}>{pm.icon}</span>
                {isActive && (
                  <div className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[8px] font-bold text-white/60 uppercase">
                    {t('settings.labels.activeCore')}
                  </div>
                )}
              </div>
              <div className="text-xs font-bold text-white">{pm.label}</div>
              {p === 'chrome' && (
                <div className="mt-1 px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[8px] font-bold text-slate-300 uppercase w-fit">
                  {t('settings.neural.noApiKey')}
                </div>
              )}
              {isActive && (
                <div
                  className={`absolute inset-0 ${pm.bg} pointer-events-none animate-pulse-slow rounded-xl`}
                />
              )}
            </button>
          );
        })}
      </div>

      <ModelChoice key={currentProvider} look={meta} />

      {currentProvider === 'ollama' && (
        <OllamaEndpointPanel
          endpoint={settings.ollamaEndpoint ?? 'http://localhost:11434'}
          onChange={(value) => handleUpdate('ollamaEndpoint', value)}
        />
      )}

      {currentProvider === 'chrome' && (
        <ChromeBuiltInPanel modelId={settings.aiModelVersion} mode={settings.hybridExecutionMode} />
      )}

      <HybridModeSelector
        selected={settings.hybridExecutionMode || 'selected-provider'}
        onSelect={(mode) => handleUpdate('hybridExecutionMode', mode)}
      />

      <GenerationParameters provider={currentProvider} />
    </div>
  );
};
