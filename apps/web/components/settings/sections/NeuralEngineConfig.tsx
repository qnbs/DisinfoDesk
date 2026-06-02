import React from 'react';
import {
  Zap, Brain, Shield, Server, Globe, Sparkles, Cpu, Activity,
} from 'lucide-react';
import { ChromeBuiltInPanel } from '../ChromeBuiltInPanel';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { ControlToggle, RangeSlider } from '../SettingsPrimitives';
import { AIProvider } from '../../../types';
import { PROVIDER_MODEL_OPTIONS, getDefaultModel } from '../../../services/aiProviderService';

export const NeuralEngineConfig: React.FC = () => {
  const { settings, handleUpdate, language } = useSettingsPage();
  const { t } = useTranslation();
  const isPro =
    settings.aiModelVersion.includes('pro') ||
    settings.aiModelVersion.includes('opus');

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
    local: {
      icon: <Sparkles size={18} />,
      color: 'text-violet-400',
      label: 'Transformers.js',
      border: 'border-violet-400/60',
      bg: 'bg-violet-400/5',
    },
  };

  const currentProvider = settings.aiProvider || 'gemini';
  const models = PROVIDER_MODEL_OPTIONS[currentProvider] || [];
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
                <span className={isActive ? pm.color : 'text-slate-600'}>{pm.icon}</span>
                {isActive && (
                  <div className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[8px] font-bold text-white/60 uppercase">
                    {t('settings.labels.activeCore')}
                  </div>
                )}
              </div>
              <div className="text-xs font-bold text-white">{pm.label}</div>
              {(p === 'local' || p === 'chrome') && (
                <div className="mt-1 px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-[8px] font-bold text-slate-300 uppercase w-fit">
                  {language === 'de' ? 'Kein API-Key' : 'No API Key'}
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {models.map((m) => {
          const isActive = settings.aiModelVersion === m.id;
          return (
            <button
              key={m.id}
              onClick={() => handleUpdate('aiModelVersion', m.id)}
              className={`relative p-5 rounded-xl border text-left overflow-hidden transition-all group ${isActive ? `bg-slate-900 ${meta.border} shadow-[0_0_20px_rgba(255,255,255,0.05)]` : 'bg-slate-950/50 border-slate-800 hover:border-slate-600'}`}
            >
              <div className="flex justify-between items-start mb-2 relative z-10">
                <span className={isActive ? meta.color : 'text-slate-600'}>{meta.icon}</span>
                {isActive && (
                  <div
                    className={`px-2 py-0.5 bg-white/5 border border-white/10 rounded text-[9px] font-bold uppercase ${meta.color}`}
                  >
                    {t('settings.labels.activeCore')}
                  </div>
                )}
              </div>
              <div className="relative z-10">
                <div className="font-bold text-white text-sm mb-1">{m.label}</div>
                <div className="text-[10px] text-slate-400 font-mono leading-relaxed">
                  {m.desc}
                </div>
              </div>
              {isActive && (
                <div
                  className={`absolute inset-0 ${meta.bg} pointer-events-none animate-pulse-slow`}
                />
              )}
            </button>
          );
        })}
      </div>

      {currentProvider === 'ollama' && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
          <label className="text-xs font-bold text-green-400 uppercase tracking-widest mb-2 block flex items-center gap-2">
            <Server size={14} /> Ollama Endpoint
          </label>
          <input
            type="url"
            value={settings.ollamaEndpoint || 'http://localhost:11434'}
            onChange={(e) => handleUpdate('ollamaEndpoint', e.target.value)}
            placeholder="http://localhost:11434"
            className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white placeholder:text-slate-500 font-mono focus:border-green-400 focus:ring-1 focus:ring-green-400/30 transition-colors"
          />
        </div>
      )}

      {currentProvider === 'chrome' && (
        <ChromeBuiltInPanel language={language} modelId={settings.aiModelVersion} />
      )}

      {currentProvider === 'local' && (
        <div className="bg-gradient-to-br from-violet-950/30 to-slate-950/30 border border-violet-500/30 rounded-xl p-5">
          <div className="flex items-start gap-3 mb-3">
            <Sparkles size={20} className="text-violet-400 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-violet-300 mb-1">
                {language === 'de'
                  ? 'Browser-KI — Kein API-Key erforderlich'
                  : 'Browser AI — No API Key Required'}
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {language === 'de'
                  ? 'KI-Modelle laufen direkt im Browser via WebAssembly (Transformers.js). Keine Daten verlassen dein Gerät. Modelle werden beim ersten Aufruf heruntergeladen und im Browser gecacht.'
                  : 'AI models run directly in your browser via WebAssembly (Transformers.js). No data leaves your device. Models are downloaded on first use and cached in the browser.'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3">
            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-violet-400 text-lg font-bold">100%</div>
              <div className="text-[9px] text-slate-500 uppercase tracking-wider">
                {language === 'de' ? 'Privat' : 'Private'}
              </div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-violet-400 text-lg font-bold">0€</div>
              <div className="text-[9px] text-slate-500 uppercase tracking-wider">
                {language === 'de' ? 'Kosten' : 'Cost'}
              </div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 text-center">
              <div className="text-violet-400 text-lg font-bold">Offline</div>
              <div className="text-[9px] text-slate-500 uppercase tracking-wider">
                {language === 'de' ? 'Fähig' : 'Capable'}
              </div>
            </div>
          </div>
          <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">
            {language === 'de'
              ? '⚠️ Hinweis: Lokale Modelle sind kleiner als Cloud-KI und liefern einfachere Ergebnisse. Für beste Qualität, nutze einen Cloud-Provider mit API-Key.'
              : '⚠️ Note: Local models are smaller than cloud AI and produce simpler results. For best quality, use a cloud provider with an API key.'}
          </p>
        </div>
      )}

      <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Cpu size={120} />
        </div>

        <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-6 flex items-center gap-2">
          <Activity size={14} className="text-accent-cyan" />{' '}
          {t('settings.labels.synapticConfiguration')}
        </h4>

        <div className="space-y-6 relative z-10">
          <RangeSlider
            label={t('settings.labels.temp')}
            value={settings.aiTemperature}
            min={0}
            max={1}
            step={0.1}
            onChange={(v) => handleUpdate('aiTemperature', v)}
            format={(v) => `${(v * 100).toFixed(0)}% Entropy`}
          />

          <div
            className={`transition-all duration-500 ${isPro ? 'opacity-100' : 'opacity-40 grayscale pointer-events-none'}`}
          >
            <RangeSlider
              label={t('settings.labels.reasoningBudget')}
              value={settings.thinkingBudget}
              min={0}
              max={8192}
              step={128}
              onChange={(v) => handleUpdate('thinkingBudget', v)}
              format={(v) => `${v} T`}
              color="bg-accent-purple"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2">
            {(['strict', 'standard', 'unrestricted'] as const).map((level) => (
              <button
                key={level}
                onClick={() => handleUpdate('safetyLevel', level)}
                className={`
                  py-2.5 px-2 sm:px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all
                  ${
                    settings.safetyLevel === level
                      ? level === 'strict'
                        ? 'bg-green-500/20 border-green-500 text-green-400'
                        : level === 'standard'
                          ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400'
                          : 'bg-red-500/20 border-red-500 text-red-400'
                      : 'bg-slate-900 border-slate-700 text-slate-500 hover:bg-slate-800'
                  }
                `}
              >
                {level}
              </button>
            ))}
          </div>
          <div className="text-[9px] text-center font-mono text-slate-500 uppercase">
            {t('settings.labels.currentSafetyProtocol')}: {settings.safetyLevel}
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-purple-950/30 to-slate-950/30 border border-purple-900/50 rounded-xl p-6">
        <h4 className="text-xs font-bold text-purple-300 uppercase tracking-widest mb-6 flex items-center gap-2">
          <Brain size={14} className="text-purple-400" /> Advanced AI Parameters
        </h4>
        <div className="space-y-6">
          <RangeSlider
            label={t('settings.labels.maxOutputTokens')}
            value={settings.maxOutputTokens}
            min={512}
            max={8192}
            step={128}
            onChange={(v) => handleUpdate('maxOutputTokens', v)}
            format={(v) => `${v} T`}
            color="bg-purple-500"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <RangeSlider
              label={t('settings.labels.topK')}
              value={settings.topK}
              min={1}
              max={40}
              step={1}
              onChange={(v) => handleUpdate('topK', v)}
              color="bg-purple-500"
            />
            <RangeSlider
              label={t('settings.labels.topP')}
              value={settings.topP}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => handleUpdate('topP', v)}
              format={(v) => v.toFixed(2)}
              color="bg-purple-500"
            />
            <RangeSlider
              label={t('settings.labels.presencePenalty')}
              value={settings.presencePenalty}
              min={-2}
              max={2}
              step={0.1}
              onChange={(v) => handleUpdate('presencePenalty', v)}
              format={(v) => v.toFixed(1)}
              color="bg-purple-500"
            />
            <RangeSlider
              label={t('settings.labels.frequencyPenalty')}
              value={settings.frequencyPenalty}
              min={-2}
              max={2}
              step={0.1}
              onChange={(v) => handleUpdate('frequencyPenalty', v)}
              format={(v) => v.toFixed(1)}
              color="bg-purple-500"
            />
          </div>

          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
              {t('settings.labels.responseFormat')}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(['text', 'json', 'markdown'] as const).map((format) => (
                <button
                  key={format}
                  onClick={() => handleUpdate('responseFormat', format)}
                  className={`py-2 px-3 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all ${
                    settings.responseFormat === format
                      ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                      : 'bg-slate-900 border-slate-700 text-slate-500 hover:bg-slate-800'
                  }`}
                >
                  {format}
                </button>
              ))}
            </div>
          </div>

          <ControlToggle
            label={t('settings.labels.enableGrounding')}
            description={t('settings.labels.enableGroundingDesc')}
            checked={settings.enableGrounding}
            onChange={(v) => handleUpdate('enableGrounding', v)}
            icon={<Shield size={18} />}
          />
        </div>
      </div>
    </div>
  );
};
