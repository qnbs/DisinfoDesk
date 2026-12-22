import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PRICES_CHECKED_ON, PROVIDER_MODEL_OPTIONS, priceOf, resolveModel, type ModelOption } from '../../config/aiModels';
import { configurationNetworkAllowed, executionSignal } from '../../services/hybrid/executionAccess';
import type { HybridExecutionMode } from '../../services/hybrid/types';
import { Button } from '../ui/Common';
import { listAvailableModels } from '../../services/aiProviderService';
import type { AvailableModel } from '../../services/providerMessages';
import { useAppSelector } from '../../store/hooks';
import { MODEL_REPLACED_LOG_ID } from '../../store/migrations/settingsV4';
import type { AIProvider, SystemLog } from '../../types';

interface ProviderLook {
  icon: React.ReactNode;
  color: string;
  border: string;
  bg: string;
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
  models: AvailableModel[];
  selected: string;
  onSelect: (id: string) => void;
}

/** Models that the provider offers and the catalog does not know yet. */
const OtherModels: React.FC<OtherModelsProps> = ({ models, selected, onSelect }) => {
  const { t } = useTranslation();
  if (models.length === 0) return null;
  return (
    <label className="block text-xs text-slate-300">
      {t('settings.neural.otherModels')}
      <select
        value={models.some(({ id }) => id === selected) ? selected : ''}
        onChange={(event) => onSelect(event.target.value)}
        className="mt-1 w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white"
      >
        <option value="" disabled>{t('settings.neural.otherModelsNone')}</option>
        {models.map(({ id, label }) => <option key={id} value={id}>{label ? `${label} (${id})` : id}</option>)}
      </select>
    </label>
  );
};

interface Discovery {
  key: string;
  pending: boolean;
  models: AvailableModel[] | null;
}

interface ModelPickerProps {
  provider: AIProvider;
  selected: string;
  look: ProviderLook;
  ollamaEndpoint?: string;
  hybridExecutionMode?: HybridExecutionMode;
  onSelect: (id: string) => void;
}

export const ModelPicker: React.FC<ModelPickerProps> = ({ provider, selected, look, ollamaEndpoint, hybridExecutionMode, onSelect }) => {
  const { t } = useTranslation();
  const [discovery, setDiscovery] = useState<Discovery>();
  const key = JSON.stringify([provider, ollamaEndpoint, hybridExecutionMode]);
  const currentDiscovery = discovery?.key === key ? discovery : undefined;
  const available = currentDiscovery?.models ?? null;
  const canDiscover = configurationNetworkAllowed(provider, ollamaEndpoint, hybridExecutionMode);
  /** undefined if a changed setting ended the request; that says nothing about the provider. */
  const load = useCallback(async () => {
    const signal = executionSignal();
    const models = await listAvailableModels(provider, ollamaEndpoint).catch(() => null);
    return signal.aborted ? undefined : models;
  }, [provider, ollamaEndpoint]);

  const discover = async () => {
    const request: Discovery = { key, pending: true, models: null };
    setDiscovery(request);
    const models = await load();
    const result = models === undefined ? undefined : { ...request, pending: false, models };
    setDiscovery((current) => current === request ? result : current);
  };

  // Listing is free and needs the stored key; without one nothing is sent. A local server is asked only on
  // request: the endpoint may be half typed, and the browser may ask for access to the local network.
  const automatic = canDiscover && provider !== 'ollama';
  useEffect(() => {
    if (!automatic) return undefined;
    let current = true;
    // Nobody asked, so only a list is worth showing. A request by the user takes precedence.
    void load().then((models) => {
      if (current && models) setDiscovery((known) => known?.key === key ? known : { key, pending: false, models });
    });
    return () => void (current = false);
  }, [automatic, load, key]);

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
            missing={available !== null && !available.some(({ id }) => id === model.id)}
            onSelect={onSelect}
          />
        ))}
      </div>
      {canDiscover && (
        <Button size="sm" variant="secondary" disabled={currentDiscovery?.pending} onClick={() => void discover()}>
          {t('settings.neural.discoverModels')}
        </Button>
      )}
      {currentDiscovery && !currentDiscovery.pending && !available && (
        <p role="status" className="text-xs text-slate-400">{t('settings.neural.discoveryUnavailable')}</p>
      )}
      <OtherModels models={(available ?? []).filter(({ id }) => !known.includes(id))} selected={current} onSelect={onSelect} />
    </div>
  );
};
