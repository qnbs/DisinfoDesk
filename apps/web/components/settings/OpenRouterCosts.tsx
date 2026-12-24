import React, { useId, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveModel } from '../../config/aiModels';
import { useLanguage } from '../../contexts/LanguageContext';
import { costAt } from '../../services/aiCostService';
import { loadKeyLimits, openRouterPrice } from '../../services/aiProviderService';
import { isLimit, readBudget, setLimit } from '../../services/openRouter/budget';
import type { KeyLimits } from '../../services/openRouter/keyLimits';
import { endPause, pausedUntil } from '../../services/openRouter/limits';
import { namedProviderError } from '../../utils/providerErrors';
import { Button } from '../ui/Common';

/** A long question and a long answer, in tokens; an analysis stays below it. */
const EXAMPLE = { input: 3000, output: 2000 };

const REFRESH_MS = 2000;

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, REFRESH_MS);
  return () => clearInterval(timer);
}

/**
 * The stored state while the card is open: answers add costs, the list of models brings prices, a month or a pause ends,
 * and other tabs write as well. The text of the state tells React whether anything has changed.
 */
function useStored<T>(read: () => T): T {
  return JSON.parse(useSyncExternalStore(subscribe, () => JSON.stringify(read()))) as T;
}

function useDollars() {
  const { i18n: { language } } = useTranslation();
  return (amount: number, digits = 2) =>
    new Intl.NumberFormat(language, { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: digits }).format(amount);
}

/** Roughly what one long answer costs with the chosen model, so that nobody is surprised afterwards. */
const Estimate: React.FC<{ model: string }> = ({ model }) => {
  const { t, i18n: { language } } = useTranslation();
  const dollars = useDollars();
  const price = useStored(() => openRouterPrice(model));
  const cost = costAt(price, EXAMPLE.input, EXAMPLE.output);
  if (cost === null) return <p>{t('settings.openRouter.costs.unknownPrice')}</p>;
  if (cost === 0) return <p>{t('settings.openRouter.costs.free')}</p>;
  return (
    <p>
      {t('settings.openRouter.costs.example', {
        cost: dollars(cost, 4), input: EXAMPLE.input.toLocaleString(language), output: EXAMPLE.output.toLocaleString(language),
      })}
    </p>
  );
};

interface Saved {
  readonly text: 'limitSaved' | 'limitRemoved' | 'limitInvalid';
  readonly limit?: number;
}

/** The sum of this month and the limit the user sets for it. */
const MonthlyLimit: React.FC = () => {
  const { t } = useTranslation();
  const dollars = useDollars();
  const inputId = useId();
  const { spentUsd, unknown, limitUsd } = useStored(readBudget);
  const [input, setInput] = useState(limitUsd === null ? '' : String(limitUsd));
  const [saved, setSaved] = useState<Saved | null>(null);

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const limit = input.trim() === '' ? null : Number(input);
    if (!isLimit(limit)) {
      setSaved({ text: 'limitInvalid' });
      return;
    }
    setLimit(limit);
    setSaved(limit === null ? { text: 'limitRemoved' } : { text: 'limitSaved', limit });
  };

  return (
    <>
      <p className="text-white">{t('settings.openRouter.costs.spent', { spent: dollars(spentUsd, 4) })}</p>
      {unknown > 0 && <p>{t('settings.openRouter.costs.unknown', { count: unknown })}</p>}
      {limitUsd !== null && spentUsd >= limitUsd && <p className="text-yellow-200">{t('settings.openRouter.costs.reached')}</p>}
      <form onSubmit={save} className="flex flex-wrap items-end gap-3">
        <label htmlFor={inputId} className="grow text-xs text-slate-300">
          {t('settings.openRouter.costs.limit')}
          <input
            id={inputId}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={input}
            onChange={({ target }) => setInput(target.value)}
            placeholder={t('settings.openRouter.costs.noLimit')}
            className="mt-1 block min-h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white md:text-sm"
          />
        </label>
        <Button type="submit" variant="secondary">{t('settings.openRouter.costs.saveLimit')}</Button>
      </form>
      <p role="status" className="text-slate-200">{saved && t(`settings.openRouter.costs.${saved.text}`, { limit: dollars(saved.limit ?? 0) })}</p>
      <p className="text-xs text-slate-400">{t('settings.openRouter.costs.limitNote')}</p>
    </>
  );
};

const LimitFacts: React.FC<{ limits: KeyLimits }> = ({ limits }) => {
  const { t } = useTranslation();
  const dollars = useDollars();
  const { remainingUsd, usedThisMonthUsd, freeRequestsLeft } = limits;
  const facts = [
    remainingUsd === null && t('settings.openRouter.costs.keyNoLimit'),
    typeof remainingUsd === 'number' && t('settings.openRouter.costs.keyRemaining', { amount: dollars(remainingUsd) }),
    usedThisMonthUsd !== undefined && t('settings.openRouter.costs.keyUsed', { amount: dollars(usedThisMonthUsd, 4) }),
    freeRequestsLeft !== undefined && t('settings.openRouter.costs.keyFree', { count: freeRequestsLeft }),
  ].filter((fact) => fact !== false);
  if (facts.length === 0) return <p>{t('settings.openRouter.costs.keyNothing')}</p>;
  return <ul className="list-disc space-y-1 pl-5">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>;
};

/** Asked only when somebody wants to know, because the request carries the key. */
const KeyLimitCheck: React.FC = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [answer, setAnswer] = useState<KeyLimits | 'loading' | { readonly error: string } | null>(null);
  const check = () => {
    setAnswer('loading');
    loadKeyLimits().then(setAnswer, (error: unknown) =>
      setAnswer({ error: error instanceof Error ? error.message : '' }));
  };
  return (
    <>
      <Button size="sm" variant="secondary" disabled={answer === 'loading'} onClick={check}>{t('settings.openRouter.costs.checkKey')}</Button>
      <div role="status">
        {answer === 'loading' && <p>{t('settings.openRouter.costs.checking')}</p>}
        {answer !== null && typeof answer === 'object' && ('error' in answer ? <p className="text-yellow-200">{namedProviderError(answer.error, language) ?? t('settings.openRouter.costs.keyFailed')}</p> : <LimitFacts limits={answer} />)}
      </div>
    </>
  );
};

/** After repeated refusals the app sends nothing for some minutes; whoever knows better can end that. */
const Pause: React.FC = () => {
  const { t, i18n: { language } } = useTranslation();
  const until = useStored(() => pausedUntil());
  const [ended, setEnded] = useState(false);
  const end = () => {
    endPause();
    setEnded(true);
  };
  return (
    <div role="status" className="space-y-2 empty:hidden">
      {until !== null && (
        <>
          <p className="text-yellow-200">
            {t('settings.openRouter.costs.paused', { time: new Date(until).toLocaleTimeString(language, { timeStyle: 'short' }) })}
          </p>
          <Button size="sm" variant="secondary" onClick={end}>{t('settings.openRouter.costs.endPause')}</Button>
        </>
      )}
      {ended && <p>{t('settings.openRouter.costs.pauseEnded')}</p>}
    </div>
  );
};

/** Costs and limits of OpenRouter, in one place next to the choice of the model. */
export const OpenRouterCosts: React.FC<{ selected: string }> = ({ selected }) => {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-5 text-sm leading-relaxed text-slate-300">
      <h2 id={titleId} className="text-sm font-bold text-white">{t('settings.openRouter.costs.title')}</h2>
      <Pause />
      <Estimate model={resolveModel('openrouter', selected)} />
      <MonthlyLimit />
      <KeyLimitCheck />
    </section>
  );
};
