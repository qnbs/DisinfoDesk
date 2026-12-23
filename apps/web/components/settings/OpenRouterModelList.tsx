import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { choosesModel, type CatalogModel } from '../../services/openRouter/catalog';
import { Button, cn } from '../ui/Common';

/** As many as fit on a few screens; hundreds at once would make a phone slow. */
const STEP = 40;

const dollars = (language: string, amount: number) =>
  new Intl.NumberFormat(language, { style: 'currency', currency: 'USD', maximumFractionDigits: 3 }).format(amount);

/** Price, length and what to know before choosing. */
export const ModelFacts: React.FC<{ model: CatalogModel }> = ({ model }) => {
  const { free, input, output, context, structured, endsOn } = model;
  const { t, i18n: { language } } = useTranslation();
  const price = free
    ? t('settings.openRouter.free')
    : t('settings.openRouter.prices', { input: dollars(language, input), output: dollars(language, output) });
  return (
    <span className="mt-1 block text-xs leading-relaxed text-slate-300">
      <span className={free ? 'font-bold text-green-300' : undefined}>{price}</span>
      {` · ${t('settings.openRouter.tokens', { tokens: context.toLocaleString(language) })}`}
      {choosesModel(model) && <span className="block text-yellow-200">{t('settings.openRouter.router')}</span>}
      {!structured && <span className="block text-yellow-200">{t('settings.openRouter.noFormat')}</span>}
      {endsOn && (
        <span className="block text-yellow-200">
          {t('settings.openRouter.ends', { date: new Date(endsOn).toLocaleDateString(language, { timeZone: 'UTC' }) })}
        </span>
      )}
    </span>
  );
};

interface ModelListProps {
  models: CatalogModel[];
  selected: string;
  onSelect: (id: string) => void;
}

export const OpenRouterModelList: React.FC<ModelListProps> = ({ models, selected, onSelect }) => {
  const { t } = useTranslation();
  const [shown, setShown] = useState(STEP);
  return (
    <>
      <ul className="space-y-2">
        {models.slice(0, shown).map((model) => (
          <li key={model.id}>
            <button
              type="button"
              aria-pressed={model.id === selected}
              onClick={() => onSelect(model.id)}
              className={cn(
                'w-full rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent-cyan',
                model.id === selected ? 'border-violet-400/60 bg-violet-400/10' : 'border-slate-800 bg-slate-900/60 hover:border-slate-600',
              )}
            >
              <span className="block text-sm font-bold wrap-anywhere text-white">{model.name}</span>
              <span className="block font-mono text-xs wrap-anywhere text-slate-400">{model.id}</span>
              <ModelFacts model={model} />
            </button>
          </li>
        ))}
      </ul>
      {models.length > shown && (
        <Button className="mt-3 w-full" size="sm" variant="secondary" onClick={() => setShown(shown + STEP)}>
          {t('settings.openRouter.more')}
        </Button>
      )}
    </>
  );
};
