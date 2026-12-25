import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveModel } from '../../config/aiModels';
import type { Catalog, CatalogModel } from '../../services/openRouter/catalog';
import { endPause } from '../../services/openRouter/limits';
import { Button } from '../ui/Common';
import { OpenRouterDialog } from './OpenRouterDialog';
import { ModelFacts } from './OpenRouterModelList';
import { useOpenRouterCatalog } from './useOpenRouterCatalog';

const Current: React.FC<{ id: string; catalog: Catalog | null }> = ({ id, catalog }) => {
  const { t } = useTranslation();
  const model: CatalogModel | undefined = catalog?.models.find((listed) => listed.id === id);
  return (
    <div className="min-w-0">
      <p className="font-mono text-xs text-slate-400">{t('settings.openRouter.current')}</p>
      <p className="mt-1 text-sm font-bold wrap-anywhere text-white">{model?.name ?? id}</p>
      {model && <ModelFacts model={model} />}
      {catalog && !model && <p className="mt-1 text-xs text-yellow-200">{t('settings.openRouter.unlisted')}</p>}
    </div>
  );
};

/** The chosen model of OpenRouter and the way to another one. */
export const OpenRouterModels: React.FC<{ selected: string; onSelect: (id: string) => void }> = ({ selected, onSelect }) => {
  const { t } = useTranslation();
  const { catalog, status, reload, need } = useOpenRouterCatalog();
  const [open, setOpen] = useState(false);
  const current = resolveModel('openrouter', selected);

  /** Another model can have another host, so the refusals so far say nothing about it. */
  const choose = (id: string) => {
    if (id !== current) endPause();
    onSelect(id);
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-violet-400/40 bg-slate-950/50 p-5 sm:flex-row sm:items-center sm:justify-between">
      <Current id={current} catalog={catalog} />
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          need();
        }}
      >
        {t('settings.openRouter.choose')}
      </Button>
      {open && (
        <OpenRouterDialog
          catalog={catalog}
          status={status}
          selected={current}
          onReload={() => void reload()}
          onClose={() => setOpen(false)}
          onSelect={choose}
        />
      )}
    </div>
  );
};
