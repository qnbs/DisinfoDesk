import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Copy, Download, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { copyShareLink } from '../../services/shareService';
import { loadClaimDraft, MAX_CLAIM_LENGTH, saveClaimDraft } from '../../utils/factCheckDraft';
import { downloadMarkdown } from '../../utils/factCheckReport';
import {
  buildClaimSheet,
  type ClaimSheet,
  findSimilarEntries,
  formatClaimSheet,
  type SimilarEntry,
} from '../../utils/ownClaim';
import { getStaticTheories } from '../../utils/theoryCatalog';
import { Button } from '../ui/Common';

export type Origin = 'archive' | 'own';

const ORIGINS: { id: Origin; label: string }[] = [
  { id: 'archive', label: 'factCheck.own.tabArchive' },
  { id: 'own', label: 'factCheck.own.tabOwn' },
];

export const ClaimOrigin: React.FC<{ value: Origin; onChange: (origin: Origin) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation();
  return (
    <fieldset className="mb-6">
      <legend className="sr-only">{t('factCheck.own.tabsLabel')}</legend>
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-700">
        {ORIGINS.map(({ id, label }) => (
          <label
            key={id}
            className={`flex min-h-11 cursor-pointer items-center justify-center px-3 py-2.5 text-center text-sm font-bold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-inset has-focus-visible:ring-accent-cyan ${
              value === id ? 'bg-accent-cyan/15 text-accent-cyan' : 'text-slate-300 hover:bg-slate-800/50'
            }`}
          >
            <input type="radio" name="claim-origin" checked={value === id} onChange={() => onChange(id)} className="sr-only" />
            {t(label)}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

export type Step = 'text' | 'compare' | 'sheet';
const STEPS: { id: Step; label: string }[] = [
  { id: 'text', label: 'factCheck.own.stepText' },
  { id: 'compare', label: 'factCheck.own.stepCompare' },
  { id: 'sheet', label: 'factCheck.own.stepSheet' },
];

export const OwnProgress: React.FC<{ step: Step }> = ({ step }) => {
  const { t } = useTranslation();
  const current = STEPS.findIndex(({ id }) => id === step);
  return (
    <ol aria-label={t('factCheck.steps.ariaLabel')} className="mb-6 grid grid-cols-3 gap-2">
      {STEPS.map(({ id, label }, i) => (
        <li
          key={id}
          aria-current={i === current ? 'step' : undefined}
          className={`border-t-2 pt-2 text-xs ${i <= current ? 'border-accent-cyan font-bold text-white' : 'border-slate-700 text-slate-400'}`}
        >
          {i + 1} {t(label)}
        </li>
      ))}
    </ol>
  );
};

/** Takes the focus when a step opens, so that screen readers and the keyboard continue there. */
const StepTitle: React.FC<{ children: string; id?: string; takeFocus?: boolean }> = ({ children, id, takeFocus = true }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (takeFocus) ref.current?.focus({ preventScroll: true });
  }, [takeFocus]);
  return <h2 ref={ref} id={id} tabIndex={-1} className="text-xl font-black text-white outline-none">{children}</h2>;
};

const Quote: React.FC<{ text: string }> = ({ text }) => (
  <blockquote className="wrap-anywhere rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-sm whitespace-pre-line text-slate-200">{text}</blockquote>
);

const TextStep: React.FC<{ text: string; returned: boolean; onChange: (text: string) => void; onNext: () => void }> = ({ text, returned, onChange, onNext }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <StepTitle id="own-claim-title" takeFocus={returned}>{t('factCheck.own.textLabel')}</StepTitle>
      <textarea
        id="own-claim"
        rows={5}
        maxLength={MAX_CLAIM_LENGTH}
        value={text}
        onChange={event => onChange(event.target.value)}
        placeholder={t('factCheck.own.textPlaceholder')}
        aria-labelledby="own-claim-title"
        aria-describedby="own-claim-hint"
        className="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-base text-white placeholder-slate-400 outline-none focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan/30"
      />
      <div className="flex justify-between gap-4 text-xs text-slate-400">
        <p id="own-claim-hint">{t('factCheck.own.staysHere')}</p>
        <span className="shrink-0">{text.length} / {MAX_CLAIM_LENGTH}</span>
      </div>
      <div className="flex justify-end pt-3">
        <Button onClick={onNext} disabled={!text.trim()} icon={<ArrowRight size={16} aria-hidden="true" />}>{t('factCheck.own.toCompare')}</Button>
      </div>
    </div>
  );
};

const EntryRow: React.FC<{ entry: SimilarEntry }> = ({ entry }) => {
  const { t } = useTranslation();
  return (
    <li aria-label={entry.title} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-slate-700 p-4">
      <div>
        <p className="font-bold text-white">{entry.title}</p>
        <p className="text-xs text-slate-400">{t('factCheck.own.sources', { count: entry.sourceCount })}</p>
      </div>
      <Link
        to={`/archive/${entry.id}`}
        aria-label={t('factCheck.own.openEntryNamed', { title: entry.title })}
        className="inline-flex min-h-11 items-center text-sm font-bold text-accent-cyan hover:underline"
      >
        {t('factCheck.own.openEntry')}
      </Link>
    </li>
  );
};

const CompareStep: React.FC<{ text: string; entries: SimilarEntry[]; onBack: () => void; onNext: () => void }> = ({ text, entries, onBack, onNext }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      <StepTitle>{t('factCheck.own.compareTitle')}</StepTitle>
      <p className="text-sm text-slate-400">{t('factCheck.own.compareHint')}</p>
      <Quote text={text} />
      {entries.length > 0
        ? <ul className="space-y-2">{entries.map(entry => <EntryRow key={entry.id} entry={entry} />)}</ul>
        : (
          <div className="space-y-3">
            <p className="text-sm text-slate-200">{t('factCheck.own.noneFound')}</p>
            <Link to="/archive" className="inline-flex min-h-11 items-center text-sm font-bold text-accent-cyan hover:underline">{t('factCheck.own.searchArchive')}</Link>
          </div>
        )}
      <div className="flex flex-wrap justify-between gap-3 pt-3">
        <Button variant="ghost" onClick={onBack} icon={<ArrowLeft size={16} aria-hidden="true" />}>{t('factCheck.own.back')}</Button>
        <Button onClick={onNext} icon={<ArrowRight size={16} aria-hidden="true" />}>{t('factCheck.own.toSheet')}</Button>
      </div>
    </div>
  );
};

const SheetActions: React.FC<{ markdown: string; onRestart: () => void }> = ({ markdown, onRestart }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<boolean | null>(null);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button onClick={async () => setCopied(await copyShareLink(markdown))} icon={<Copy size={16} aria-hidden="true" />}>{t('factCheck.own.copy')}</Button>
        <Button variant="secondary" onClick={() => downloadMarkdown({ markdown, name: 'claim-worksheet' })} icon={<Download size={16} aria-hidden="true" />}>{t('factCheck.own.download')}</Button>
        <Button variant="ghost" onClick={onRestart} icon={<RotateCcw size={16} aria-hidden="true" />}>{t('factCheck.own.restart')}</Button>
      </div>
      <p role="status" className="min-h-5 text-sm text-slate-200">{copied !== null && t(copied ? 'factCheck.own.copied' : 'factCheck.own.copyFailed')}</p>
    </>
  );
};

const SheetStep: React.FC<{ sheet: ClaimSheet; onBack: () => void; onRestart: () => void }> = ({ sheet, onBack, onRestart }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <StepTitle>{t('factCheck.own.sheetTitle')}</StepTitle>
      <div className="space-y-2">
        <p className="inline-block rounded-lg border border-amber-500 px-3 py-1 text-sm font-bold text-amber-400">{t('factCheck.own.notChecked')}</p>
        <p className="text-sm text-slate-300">{t('factCheck.own.notCheckedWhy')}</p>
      </div>
      <section aria-labelledby="own-statements" className="space-y-3">
        <h3 id="own-statements" className="font-bold text-accent-cyan">{t('factCheck.own.statements')}</h3>
        <ol className="list-decimal space-y-3 pl-6 text-white">
          {sheet.statements.map(({ text: statement, entries }, i) => (
            <li key={i}>
              <p className="wrap-anywhere">{statement}</p>
              {entries.length === 0 && <p className="text-sm text-amber-400">{t('factCheck.own.sourceMissing')}</p>}
              {entries.map(entry => (
                <Link key={entry.id} to={`/archive/${entry.id}`} className="block py-1 text-sm text-accent-cyan hover:underline">
                  {t('factCheck.own.similarEntry', { title: entry.title, count: entry.sourceCount })}
                </Link>
              ))}
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="own-questions" className="space-y-3">
        <h3 id="own-questions" className="font-bold text-accent-cyan">{t('factCheck.own.questions')}</h3>
        <ul className="list-disc space-y-2 pl-6 text-sm text-slate-200">{sheet.questions.map(question => <li key={question}>{question}</li>)}</ul>
      </section>
      <SheetActions markdown={formatClaimSheet(sheet)} onRestart={onRestart} />
      <Button variant="ghost" onClick={onBack} icon={<ArrowLeft size={16} aria-hidden="true" />}>{t('factCheck.own.back')}</Button>
    </div>
  );
};

/** A claim of one's own: compared on the device, ending in a worksheet and never in a verdict. */
export const OwnClaim: React.FC<{ step: Step; onStep: (step: Step) => void }> = ({ step, onStep }) => {
  const { language } = useLanguage();
  const archive = useMemo(() => ({ theories: getStaticTheories(language), language }), [language]);
  const [text, setText] = useState(loadClaimDraft);
  // The first step takes the focus only when coming back, not when the page opens.
  const [returned, setReturned] = useState(false);
  const entries = useMemo(() => (step === 'compare' ? findSimilarEntries(text, archive) : []), [step, text, archive]);
  const sheet = useMemo(() => (step === 'sheet' ? buildClaimSheet(text, archive) : null), [step, text, archive]);

  const change = (value: string) => {
    setText(value);
    saveClaimDraft(value);
  };
  const backToText = () => {
    setReturned(true);
    onStep('text');
  };
  const restart = () => {
    change('');
    backToText();
  };

  if (sheet) return <SheetStep sheet={sheet} onBack={() => onStep('compare')} onRestart={restart} />;
  if (step === 'compare') return <CompareStep text={text} entries={entries} onBack={backToText} onNext={() => onStep('sheet')} />;
  return <TextStep text={text} returned={returned} onChange={change} onNext={() => onStep('compare')} />;
};
