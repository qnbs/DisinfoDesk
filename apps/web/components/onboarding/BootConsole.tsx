import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { APP_VERSION } from '../../config/appInfo';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAppSelector } from '../../store/hooks';
import { getStaticTheories } from '../../utils/theoryCatalog';
import { useReducedMotion } from '../ui/useReducedMotion';
import { type BootLine, type BootState, bootLines, readEnvironment } from './bootLines';

/** Time between two lines, and the pause before the briefing begins. */
const LINE_MS = 100;
const PAUSE_MS = 900;

/** The real time at which a line appeared, as the console of earlier versions showed it. */
const clock = () => new Date().toTimeString().slice(0, 8);

const MARK: Record<BootState, string> = { ok: '✓', missing: '⚠', info: '›' };
const TONE: Record<BootState, string> = { ok: 'text-emerald-300', missing: 'text-amber-300', info: 'text-slate-200' };

/** The ambience of the console: grid, light and grain. Decoration only. */
export const ConsoleBackdrop: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute inset-0 bg-cyber-grid bg-[length:40px_40px] opacity-[0.08]" />
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(6,182,212,0.14),transparent_60%)]" />
    <div className="absolute inset-0 bg-noise opacity-[0.05]" />
  </div>
);

/**
 * Shows the lines one after the other, each with the time it appeared, and continues by itself. With reduced motion
 * all lines appear at once, and the sequence waits for the person.
 */
function useBootSequence(count: number, reduced: boolean, onDone: () => void) {
  const [shown, setShown] = useState(reduced ? count : 0);
  const [stamps, setStamps] = useState<string[]>(() => (reduced ? Array.from({ length: count }, clock) : []));
  const finished = reduced || shown >= count;

  useEffect(() => {
    if (reduced) {
      // Turned on while the lines are typing: show the rest now, with the time they appear, and stay complete.
      if (shown >= count) return undefined;
      const rest = window.setTimeout(() => {
        setStamps((times) => [...times, ...Array.from({ length: count - times.length }, clock)]);
        setShown(count);
      }, 0);
      return () => window.clearTimeout(rest);
    }
    const timer = finished
      ? window.setTimeout(onDone, PAUSE_MS)
      : window.setTimeout(() => {
        setShown((lines) => lines + 1);
        setStamps((times) => [...times, clock()]);
      }, LINE_MS);
    return () => window.clearTimeout(timer);
  }, [reduced, finished, shown, count, onDone]);

  return { shown: finished ? count : shown, stamps, finished };
}

const BootLineItem: React.FC<{ line: BootLine; stamp: string }> = ({ line: { key, state, values }, stamp }) => {
  const { t } = useTranslation();
  const welcome = key === 'welcome';
  return (
    <li className={welcome ? 'flex gap-2 pt-2 text-base font-semibold text-accent-cyan' : `flex gap-2 ${TONE[state]}`}>
      <span aria-hidden="true" className="shrink-0 text-[10px] leading-6 tabular-nums text-slate-400">[{stamp}]</span>
      {!welcome && <span aria-hidden="true">{MARK[state]}</span>}
      <span>{t(`onboarding.boot.lines.${key}`, values)}</span>
    </li>
  );
};

const WindowBar: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-slate-800 px-4 py-3">
      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-danger-red/80" />
      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-accent-amber/80" />
      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-success-green/80" />
      {/* Not a heading: the global h1–h6 rule of styles.css would override this small, spaced type. */}
      <p id="boot-title" className="ml-2 font-mono text-xs uppercase tracking-[0.2em] text-slate-300">
        <span aria-hidden="true" className="mr-2 text-accent-cyan">›_</span>{t('onboarding.boot.header')}
      </p>
    </div>
  );
};

interface BootConsoleProps {
  /** Called once, when the intro has finished or is skipped. */
  onDone: () => void;
}

/**
 * The Welcome Agent Intro Console (#302): a short, skippable staging of the first start. Its lines report the real
 * state of the app in this browser. With reduced motion it shows all lines at once and waits for the person.
 */
export const BootConsole: React.FC<BootConsoleProps> = ({ onDone }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const provider = useAppSelector((state) => state.settings.config.aiProvider);
  const lines = useMemo(
    () => bootLines(readEnvironment(APP_VERSION, getStaticTheories(language).length, provider)),
    [language, provider],
  );
  const { shown, stamps, finished } = useBootSequence(lines.length, useReducedMotion(), onDone);
  const action = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    action.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="boot-title"
      onKeyDown={(event) => event.key === 'Escape' && onDone()}
      className="relative flex h-[32rem] max-h-full w-full max-w-2xl animate-fade-in-up flex-col"
    >
      <div aria-hidden="true" className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-accent-cyan/25 to-accent-purple/25 opacity-60 blur-2xl" />
      {/* The lines scroll on short screens, so that the button below stays within reach. */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-700/60 bg-mystic-dark/90 shadow-glass-lg backdrop-blur-xl">
        <WindowBar />
        <div className="relative min-h-0 flex-1 overflow-y-auto p-6 md:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,rgba(0,0,0,0.3)_50%)] bg-[length:100%_4px] opacity-20" />
          <div role="log" aria-live="polite" className="relative">
            <ol className="space-y-2 font-mono text-sm leading-relaxed">
              {lines.slice(0, shown).map((line, index) => <BootLineItem key={line.key} line={line} stamp={stamps[index] ?? ''} />)}
              {!finished && <li aria-hidden="true" className="animate-pulse text-accent-cyan">_</li>}
            </ol>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
            {t('onboarding.boot.footer', { version: APP_VERSION, language: t(`onboarding.language.${language}`) })}
          </p>
          <button
            ref={action}
            type="button"
            onClick={onDone}
            className="min-h-11 rounded-lg border border-accent-cyan/40 px-4 font-mono text-sm uppercase tracking-wider text-accent-cyan hover:bg-accent-cyan/10"
          >
            {t(finished ? 'onboarding.boot.continue' : 'onboarding.boot.skip')}
          </button>
        </div>
      </div>
    </div>
  );
};
