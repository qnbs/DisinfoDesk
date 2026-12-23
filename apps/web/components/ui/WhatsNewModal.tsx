import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Sparkles, CheckCircle2, AlertCircle, Zap, Terminal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Language } from '../../types';
import { toLocaleTag } from '../../utils/localizedContent';
import '../../i18n/pages/whatsNew';

type ChangelogBadge = 'new' | 'improved' | 'fixed' | 'security';

interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  items: string[];
  badge?: ChangelogBadge;
}

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDismiss: () => void;
}

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const BADGE_STYLES: Readonly<Record<ChangelogBadge, string>> = {
  new: 'bg-accent-cyan/20 text-accent-cyan border border-accent-cyan/40',
  improved: 'bg-accent-purple/20 text-accent-purple border border-accent-purple/40',
  fixed: 'bg-success-green/20 text-success-green border border-success-green/40',
  security: 'bg-danger-red/20 text-danger-red border border-danger-red/40',
};

function renderBadgeIcon(badge: ChangelogBadge): React.ReactNode {
  switch (badge) {
    case 'new':
      return <Sparkles size={12} className="mr-1" aria-hidden="true" />;
    case 'improved':
      return <Zap size={12} className="mr-1" aria-hidden="true" />;
    case 'fixed':
      return <CheckCircle2 size={12} className="mr-1" aria-hidden="true" />;
    case 'security':
      return <AlertCircle size={12} className="mr-1" aria-hidden="true" />;
  }
}

function trapDialogFocus(container: HTMLElement | null, event: KeyboardEvent): void {
  if (!container || event.key !== 'Tab') return;
  const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  if (items.length === 0) return;

  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const isInside = active instanceof HTMLElement && items.includes(active);
  const boundary = event.shiftKey ? first : last;

  if (!isInside || active === boundary) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ isOpen, onClose, onDismiss }) => {
  const { t, i18n } = useTranslation();
  const [selectedVersion, setSelectedVersion] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const animate = isOpen;

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      trapDialogFocus(panelRef.current, e);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen, onClose]);

  const changelogEntries = useMemo(
    () => t('whatsNew.entries', { returnObjects: true }) as ChangelogEntry[],
    [t],
  );

  if (!isOpen) return null;

  const changelog = changelogEntries[selectedVersion];
  if (!changelog) return null;

  const dateLocale = toLocaleTag(i18n.language as Language);

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-[9998] transition-opacity duration-300 ${
          animate ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <dialog
        open={isOpen}
        aria-modal="true"
        aria-labelledby="whats-new-modal-title"
        className={`fixed inset-0 z-[9999] m-0 flex h-full w-full max-h-none max-w-none items-center justify-center border-0 bg-transparent p-3 sm:p-4 no-print ${
          animate ? 'animate-fade-in-scale' : ''
        }`}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div
          ref={panelRef}
          className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-700/50 bg-[var(--dd-color-glass)] shadow-2xl ring-1 ring-white/5"
        >
          <div className="absolute inset-0 bg-cyber-grid bg-[length:40px_40px] opacity-[0.03] pointer-events-none" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,rgba(0,0,0,0.15)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20 z-[1]" />

          <div className="relative z-[2] shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-800/80 bg-slate-900/50">
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-accent-cyan/50 via-accent-purple/30 to-transparent" />
            <div className="flex items-start sm:items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="absolute inset-0 bg-accent-cyan/20 blur-lg rounded-full" />
                  <div className="relative p-2 bg-slate-950 rounded-lg border border-slate-700/50">
                    <Terminal size={18} className="text-accent-cyan drop-shadow-[0_0_6px_rgba(6,182,212,0.6)]" />
                  </div>
                </div>
                <div className="min-w-0">
                  <h2 id="whats-new-modal-title" className="text-sm sm:text-base font-black text-white uppercase tracking-wider leading-tight break-words">
                    {t('whatsNew.title')}
                  </h2>
                  <p className="text-[10px] text-slate-400 font-mono uppercase tracking-[0.12em] sm:tracking-[0.2em] mt-0.5 break-words">
                    {t('whatsNew.subtitle')}
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                className="shrink-0 flex min-h-[44px] min-w-[44px] items-center justify-center hover:bg-slate-800/80 rounded-lg transition-colors text-slate-400 hover:text-white focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none border border-transparent hover:border-slate-700/50"
                aria-label={t('common.close')}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="relative z-[2] min-h-0 flex-1 overflow-y-auto custom-scrollbar">
            <div className="px-4 sm:px-6 py-4 sm:py-5">
              {changelogEntries.length > 1 && (
                <div className="mb-5 sm:mb-6 flex gap-2 overflow-x-auto pb-2">
                  {changelogEntries.map((entry, idx) => (
                    <button
                      type="button"
                      key={entry.version}
                      onClick={() => setSelectedVersion(idx)}
                      className={`shrink-0 px-3 py-1.5 rounded-lg font-mono text-xs whitespace-nowrap transition-all border ${
                        selectedVersion === idx
                          ? 'bg-accent-cyan/10 text-accent-cyan font-bold border-accent-cyan/40 whats-new-accent-control'
                          : 'bg-slate-900/50 text-slate-400 hover:bg-slate-800 border-slate-700/50 hover:text-white'
                      }`}
                    >
                      v{entry.version}
                    </button>
                  ))}
                </div>
              )}

              <div className="mb-5">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-tight break-words">{changelog.title}</h3>
                  {changelog.badge && (
                    <span className={`inline-flex shrink-0 items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${BADGE_STYLES[changelog.badge]}`}>
                      {renderBadgeIcon(changelog.badge)}
                      {t(`whatsNew.badges.${changelog.badge}`)}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                  {t('whatsNew.released')}{' '}
                  {new Date(changelog.date).toLocaleDateString(dateLocale, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>

              <ul className="space-y-2.5">
                {changelog.items.map((item, idx) => (
                  <li key={idx} className="flex gap-3 text-sm group">
                    <span className="text-accent-cyan mt-0.5 flex-shrink-0 font-mono text-xs opacity-70 group-hover:opacity-100 transition-opacity">▹</span>
                    <span className="text-slate-300 flex-1 leading-relaxed break-words">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="my-5 h-px bg-gradient-to-r from-transparent via-slate-700/30 to-transparent" />

              <div className="bg-slate-950/50 border border-slate-800/40 rounded-lg p-3.5 sm:p-4 text-[11px] text-slate-400 font-mono">
                <p className="leading-relaxed break-words">{t('whatsNew.releaseNotes')}</p>
              </div>
            </div>
          </div>

          <div className="relative z-[2] shrink-0 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-800/80 bg-slate-900/50 flex flex-wrap gap-2.5 sm:gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all font-bold text-xs uppercase tracking-wider border border-slate-700/50 hover:border-slate-600 focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none"
            >
              {t('common.close')}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-accent-cyan/10 hover:bg-accent-cyan/20 text-accent-cyan whats-new-accent-control border border-accent-cyan/30 hover:border-accent-cyan/50 transition-all font-bold text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.15)] hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none"
            >
              {t('whatsNew.gotIt')}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
};
