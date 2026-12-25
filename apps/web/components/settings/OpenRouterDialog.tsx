import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { configurationNetworkAllowed, executionMode } from '../../services/hybrid/executionAccess';
import { filterCatalog, type Catalog, type CatalogFilter } from '../../services/openRouter/catalog';
import { Button, CyberSelect } from '../ui/Common';
import { OpenRouterModelList } from './OpenRouterModelList';

const NO_FILTER: CatalogFilter = { search: '', maxPrice: null, minContext: 0, structured: false };
/** US dollars per million tokens of the answer. */
const PRICE_STEPS = [1, 5, 15];
const CONTEXT_STEPS = [32_000, 128_000, 1_000_000];
const FIELD = 'w-full min-h-11 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white md:text-sm';

interface FiltersProps {
  filter: CatalogFilter;
  onChange: (change: Partial<CatalogFilter>) => void;
}

const Filters: React.FC<FiltersProps> = ({ filter, onChange }) => {
  const { t, i18n: { language } } = useTranslation();
  const price = (amount: number) =>
    new Intl.NumberFormat(language, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
  return (
    <div className="grid grid-cols-2 gap-3">
      <input
        type="search"
        value={filter.search}
        onChange={({ target }) => onChange({ search: target.value })}
        aria-label={t('settings.openRouter.search')}
        placeholder={t('settings.openRouter.search')}
        autoComplete="off"
        spellCheck={false}
        className={`${FIELD} col-span-2`}
      />
      <label className="text-xs text-slate-300">
        {t('settings.openRouter.price')}
        <CyberSelect
          active={filter.maxPrice !== null}
          value={filter.maxPrice ?? ''}
          onChange={({ target }) => onChange({ maxPrice: target.value === '' ? null : Number(target.value) })}
          wrapperClassName="mt-1"
          className="text-base md:text-sm"
        >
          <option value="">{t('settings.openRouter.anyPrice')}</option>
          <option value={0}>{t('settings.openRouter.freeOnly')}</option>
          {PRICE_STEPS.map((step) => <option key={step} value={step}>{t('settings.openRouter.upTo', { price: price(step) })}</option>)}
        </CyberSelect>
      </label>
      <label className="text-xs text-slate-300">
        {t('settings.openRouter.context')}
        <CyberSelect
          active={filter.minContext > 0}
          value={filter.minContext}
          onChange={({ target }) => onChange({ minContext: Number(target.value) })}
          wrapperClassName="mt-1"
          className="text-base md:text-sm"
        >
          <option value={0}>{t('settings.openRouter.anyContext')}</option>
          {CONTEXT_STEPS.map((step) => (
            <option key={step} value={step}>{t('settings.openRouter.atLeast', { tokens: step.toLocaleString(language) })}</option>
          ))}
        </CyberSelect>
      </label>
      <label className="col-span-2 flex min-h-11 items-center gap-3 text-sm text-slate-200">
        <input
          type="checkbox"
          checked={filter.structured}
          onChange={({ target }) => onChange({ structured: target.checked })}
          className="h-6 w-6 shrink-0 accent-violet-400"
        />
        {t('settings.openRouter.structured')}
      </label>
    </div>
  );
};

/** The heading above the modes, on the same page as the list. */
export const MODE_HEADING_ID = 'execution-mode';

/** The list failed because the mode allows no request to OpenRouter. The mode is not changed for the user. */
const BlockedByMode: React.FC<{ onLeave: () => void }> = ({ onLeave }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
      <p role="alert" className="text-sm text-amber-300">
        {t('settings.openRouter.blocked', { mode: t(`settings.hybridMode.options.${executionMode()}.label`) })}
      </p>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          onLeave();
          document.getElementById(MODE_HEADING_ID)?.focus();
        }}
      >
        {t('settings.openRouter.toMode')}
      </Button>
    </div>
  );
};

/** Says what is happening and how many models are left; read aloud when it changes. */
const ListStatus: React.FC<{ status: DialogProps['status']; known: boolean; count: number; onLeave: () => void }> = ({ status, known, count, onLeave }) => {
  const { t } = useTranslation();
  const blocked = status === 'failed' && !configurationNetworkAllowed('openrouter');
  const found = count > 0 ? t('settings.openRouter.found', { count }) : t('settings.openRouter.none');
  return (
    <>
      {blocked && <BlockedByMode onLeave={onLeave} />}
      <p role="status" className="text-xs text-slate-300">
        {status !== 'idle' && !blocked && `${t(`settings.openRouter.${status}`)} `}
        {known && found}
      </p>
    </>
  );
};

interface DialogProps {
  catalog: Catalog | null;
  status: 'idle' | 'loading' | 'failed';
  selected: string;
  onSelect: (id: string) => void;
  onReload: () => void;
  onClose: () => void;
}

/** A sheet from below on phones, a window on larger screens. The browser keeps the focus inside and closes it with Escape. */
export const OpenRouterDialog: React.FC<DialogProps> = ({ catalog, status, selected, onSelect, onReload, onClose }) => {
  const { t, i18n: { language } } = useTranslation();
  const [filter, setFilter] = useState(NO_FILTER);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const models = useMemo(() => filterCatalog(catalog?.models ?? [], filter), [catalog, filter]);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    // Not the search field: on a phone, the keyboard would cover the list before anybody wants to type.
    closeButton.current?.focus();
  }, []);

  /** Closed by the browser, the dialog gives the focus back to the button that opened it. */
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      // Only a press beside the sheet hits the dialog itself.
      onClick={({ target }) => target === dialog.current && close()}
      className="fixed inset-x-0 top-auto bottom-0 m-0 h-[88dvh] max-h-none w-full max-w-none rounded-t-3xl border border-accent-cyan/30 bg-mystic-dark p-0 text-slate-200 backdrop:bg-slate-950/75 md:inset-0 md:m-auto md:h-[80dvh] md:max-w-2xl md:rounded-2xl"
    >
      <div className="flex h-full flex-col">
        <div className="shrink-0 space-y-3 border-b border-slate-800 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id={titleId} className="font-display text-base font-bold text-white">{t('settings.openRouter.title')}</h2>
            <button
              ref={closeButton}
              type="button"
              onClick={close}
              aria-label={t('common.close')}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-200 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <Filters filter={filter} onChange={(change) => setFilter((before) => ({ ...before, ...change }))} />
          <ListStatus status={status} onLeave={close} known={catalog !== null} count={models.length} />
        </div>
        <div className="custom-scrollbar flex-1 overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {/* A new filter starts at the top again. */}
          <OpenRouterModelList key={JSON.stringify(filter)} models={models} selected={selected} onSelect={(id) => { onSelect(id); close(); }} />
          <div className="mt-4 space-y-2 text-xs text-slate-400">
            <p>{t('settings.openRouter.note')}</p>
            {catalog && <p>{t('settings.openRouter.asOf', { date: new Date(catalog.loadedAt).toLocaleString(language) })}</p>}
            <Button size="sm" variant="secondary" disabled={status === 'loading'} onClick={onReload}>{t('settings.openRouter.reload')}</Button>
          </div>
        </div>
      </div>
    </dialog>
  );
};
