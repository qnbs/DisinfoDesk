import React, { useEffect, useRef } from 'react';
import { Download, Search, X, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { APP_VERSION } from '@/config/appInfo';
import { cn } from '../ui/Common';
import { ICON_FLOURISH, NAV_EMOJI, NAV_GROUPS } from './navigation';

interface MobileNavSheetProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onNavigate: () => void;
  readonly onSearch: () => void;
  readonly onInstall: (() => void) | null;
}

interface SheetLinkProps {
  readonly id: string;
  readonly path: string;
  readonly Icon: LucideIcon;
  readonly onNavigate: () => void;
}

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function trapSheetFocus(container: HTMLElement, event: KeyboardEvent): void {
  if (event.key !== 'Tab') return;
  const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  if (items.length === 0) return;

  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const isInside = active instanceof HTMLElement && items.includes(active);

  if (!isInside) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

const SheetNavLink: React.FC<SheetLinkProps> = ({ id, path, Icon, onNavigate }) => {
  const { t } = useTranslation();
  return (
    <NavLink
      to={path}
      end={path === '/'}
      onClick={onNavigate}
      className={({ isActive }) => cn(
        'group relative flex min-h-12 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent-cyan',
        isActive
          ? 'border-accent-cyan/35 bg-accent-cyan/12 font-semibold text-white shadow-[0_0_16px_rgba(6,182,212,0.14)]'
          : 'border-slate-800/80 bg-slate-900/50 text-slate-200 hover:border-slate-700 hover:bg-slate-800/70 hover:text-white active:bg-slate-800',
      )}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span aria-hidden="true" className="absolute top-1/2 left-0 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-accent-cyan shadow-[0_0_10px_rgba(6,182,212,0.7)]" />
          )}
          <span aria-hidden="true" className={cn('inline-flex w-5 shrink-0 justify-center', isActive ? 'text-accent-cyan' : 'text-slate-300')}>
            {NAV_EMOJI[id]
              ? <span className={cn('inline-block text-base leading-none', ICON_FLOURISH[id])}>{NAV_EMOJI[id]}</span>
              : <Icon size={18} className={ICON_FLOURISH[id]} />}
          </span>
          <span className="min-w-0 flex-1 truncate font-display text-xs font-bold tracking-wide text-inherit uppercase">
            {t(`nav.${id}`)}
          </span>
          {isActive && <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-accent-cyan shadow-[0_0_8px_rgba(6,182,212,0.9)]" />}
        </>
      )}
    </NavLink>
  );
};

/**
 * Thumb-reachable modal bottom sheet exposing the complete navigation inventory on mobile (#224).
 * Uses `NAV_GROUPS` as the single source of truth, traps keyboard focus, closes on Escape/backdrop/route
 * change, respects safe-area insets, and provides a calm reduced-motion alternative.
 */
export const MobileNavSheet: React.FC<MobileNavSheetProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onSearch,
  onInstall,
}) => {
  const { t } = useTranslation();
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      const sheet = sheetRef.current;
      if (sheet) trapSheetFocus(sheet, event);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-70 md:hidden" role="presentation">
      <div
        aria-hidden="true"
        data-testid="mobile-nav-backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none"
      />
      <div
        ref={sheetRef}
        id="mobile-nav-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-nav-sheet-title"
        className="fixed inset-x-0 bottom-0 z-10 flex max-h-[82dvh] flex-col rounded-t-3xl border-t border-accent-cyan/30 bg-mystic-dark/95 shadow-[0_-16px_48px_rgba(0,0,0,0.85)] backdrop-blur-2xl animate-fade-in-up motion-reduce:animate-none"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent-cyan/60 to-transparent" />

        <div className="flex shrink-0 flex-col items-center border-b border-slate-800/80 px-4 pt-2.5 pb-3">
          <span aria-hidden="true" className="mb-2 h-1 w-10 rounded-full bg-slate-600/80" />
          <div className="flex w-full items-center justify-between gap-2">
            <h2 id="mobile-nav-sheet-title" className="font-display text-sm font-bold tracking-wider text-white uppercase">
              {t('layout.mainNavigation')}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onSearch}
                aria-label={t('common.openSearch')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-200 outline-none transition-colors hover:border-accent-cyan/40 hover:text-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan"
              >
                <Search size={18} aria-hidden="true" />
              </button>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label={t('common.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-200 outline-none transition-colors hover:border-accent-cyan/40 hover:text-white focus-visible:ring-2 focus-visible:ring-accent-cyan"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {NAV_GROUPS.map(({ id, pages }) => (
            <div key={id} role="group" aria-labelledby={`sheet-group-${id}`} className="space-y-2">
              <p id={`sheet-group-${id}`} className="px-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                {t(`layout.groups.${id}`)}
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {pages.map(({ id: page, path, Icon }) => (
                  <SheetNavLink key={page} id={page} path={path} Icon={Icon} onNavigate={onNavigate} />
                ))}
              </div>
            </div>
          ))}

          {onInstall && (
            <button
              type="button"
              onClick={() => {
                onInstall();
                closeButtonRef.current?.focus();
              }}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-accent-cyan/35 bg-gradient-to-r from-accent-cyan/15 to-accent-purple/15 px-4 text-xs font-bold tracking-wider text-slate-100 uppercase outline-none transition-colors hover:border-accent-cyan/60 focus-visible:ring-2 focus-visible:ring-accent-cyan"
            >
              <Download size={16} aria-hidden="true" className="text-accent-cyan" />
              <span>{t('layout.install')}</span>
            </button>
          )}

          <p className="border-t border-slate-800/80 pt-3 text-center font-mono text-[11px] tracking-widest text-slate-400 uppercase">
            {t('layout.version', { version: APP_VERSION })}
          </p>
        </div>
      </div>
    </div>
  );
};
