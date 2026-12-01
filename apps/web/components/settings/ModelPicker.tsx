import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PRICES_CHECKED_ON, PROVIDER_MODEL_OPTIONS, priceOf, resolveModel, type ModelOption } from '../../config/aiModels';
import { listAvailableModels } from '../../services/aiProviderService';
import { useAppSelector } from '../../store/hooks';
import { MODEL_REPLACED_LOG_ID } from '../../store/migrations/settingsV4';
import type { AIProvider, SystemLog } from '../../types';

interface ProviderLook {
  icon: React.ReactNode;
  color: string;
  border: string;
  bg: string;
}

/** The endpoint is typed letter by letter; only the one that stays is asked. */
const SETTLE_MS = 400;

/** What the provider offers for the stored key; null until known, or if it cannot be known. */
function useAvailableModels(provider: AIProvider, ollamaEndpoint?: string) {
  const source = `${provider} ${provider === 'ollama' ? ollamaEndpoint : ''}`;
  const [answer, setAnswer] = useState<{ source: string; models: string[] | null } | null>(null);
  const settled = useRef(false);

  useEffect(() => {
    let current = true;
    const ask = async () => {
      const models = await listAvailableModels(provider, ollamaEndpoint);
      if (current) setAnswer({ source, models });
    };
    const timer = window.setTimeout(() => void ask(), settled.current ? SETTLE_MS : 0);
    settled.current = true;
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [provider, ollamaEndpoint, source]);

  return answer?.source === source ? answer.models : null;
}

const ModelNote: React.FC<{ model: ModelOption; missing: boolean }> = ({ model, missing }) => {
  const { t } = useTranslation();
  const price = priceOf(model.id);
  return (
    <div className="text-xs text-slate-300 leading-relaxed">
      {model.desc}
      {price && t('settings.neural.price', { input: price.input, output: price.output, date: PRICES_CHECKED_ON })}
      {missing && <span className="block text-yellow-200">{t('settings.neural.notAvailable')}</span>}
    </div>
  );
};

interface ModelCardProps {
  model: ModelOption;
  look: ProviderLook;
  active: boolean;
  missing: boolean;
  onSelect: (id: string) => void;
}

const ModelCard: React.FC<ModelCardProps> = ({ model, look, active, missing, onSelect }) => {
  const { t } = useTranslation();
  const frame = active
    ? `bg-slate-900 ${look.border} shadow-[0_0_20px_rgba(255,255,255,0.05)]`
    : 'bg-slate-950/50 border-slate-800 hover:border-slate-600';
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={missing}
      onClick={() => onSelect(model.id)}
      className={`relative p-5 rounded-xl border text-left overflow-hidden transition-all disabled:cursor-not-allowed ${frame}`}
    >
      <div className="flex justify-between items-start mb-2">
        <span className={active ? look.color : 'text-slate-400'} aria-hidden="true">{look.icon}</span>
        {active && (
          <span className={`px-2 py-0.5 bg-white/5 border border-white/10 rounded text-xs font-bold ${look.color}`}>
            {t('settings.labels.activeCore')}
          </span>
        )}
      </div>
      <div className="font-bold text-white text-sm mb-1">{model.label}</div>
      <ModelNote model={model} missing={missing} />
    </button>
  );
};

interface OtherModelsProps {
  ids: string[];
  selected: string;
  onSelect: (id: string) => void;
}

/** Models that the provider offers and the catalog does not know yet. */
const OtherModels: React.FC<OtherModelsProps> = ({ ids, selected, onSelect }) => {
  const { t } = useTranslation();
  if (ids.length === 0) return null;
  return (
    <label className="block text-xs text-slate-300">
      {t('settings.neural.otherModels')}
      <select
        value={ids.includes(selected) ? selected : ''}
        onChange={(event) => onSelect(event.target.value)}
        className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white"
      >
        <option value="" disabled>{t('settings.neural.otherModelsNone')}</option>
        {ids.map((id) => <option key={id} value={id}>{id}</option>)}
      </select>
    </label>
  );
};

interface ModelPickerProps {
  provider: AIProvider;
  selected: string;
  look: ProviderLook;
  ollamaEndpoint?: string;
  onSelect: (id: string) => void;
}

export const ModelPicker: React.FC<ModelPickerProps> = ({ provider, selected, look, ollamaEndpoint, onSelect }) => {
  const available = useAvailableModels(provider, ollamaEndpoint);
  const replaced = useAppSelector(({ settings }) => (settings.logs as SystemLog[]).find(({ id }) => id === MODEL_REPLACED_LOG_ID));
  const models = PROVIDER_MODEL_OPTIONS[provider];
  const known = models.map(({ id }) => id);
  const current = resolveModel(provider, selected);

  return (
    <div className="space-y-4">
      {replaced && <p role="status" className="text-xs text-yellow-200">{replaced.message}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {models.map((model) => (
          <ModelCard
            key={model.id}
            model={model}
            look={look}
            active={current === model.id}
            missing={available !== null && !available.includes(model.id)}
            onSelect={onSelect}
          />
        ))}
      </div>
      <OtherModels ids={(available ?? []).filter((id) => !known.includes(id))} selected={current} onSelect={onSelect} />
    </div>
  );
};
