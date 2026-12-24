import React from 'react';
import { Menu, Terminal, X } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '../ui/Common';
import { ICON_FLOURISH, MOBILE_PAGES, NAV_EMOJI, NAV_GROUPS } from './navigation';

const PALETTE_TRIGGER =
  'group flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-transparent text-slate-300 outline-none transition-all hover:border-accent-cyan/45 hover:bg-slate-900/75 hover:text-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan md:border-slate-800/90 md:bg-slate-900/75 md:px-3 md:shadow-inner md:hover:shadow-[0_0_14px_rgba(6,182,212,0.2)]';

const DOCK_SLOT =
  'group relative flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-0 py-1 text-center text-[9.5px] leading-tight font-medium tracking-[-0.025em] outline-none transition-colors active:bg-slate-800/50 focus-visible:ring-2 focus-visible:ring-accent-cyan focus-visible:ring-inset min-[360px]:gap-1 min-[360px]:text-[10.5px] min-[360px]:tracking-normal';

function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
}

interface ShellHeaderProps {
  readonly onOpenCommandPalette: () => void;
  readonly inert?: boolean;
}

/**
 * Unified top shell bar (#224, #474): compact brand + single top-right Command Palette trigger on mobile,
 * collapsing to a slim top-right desktop/tablet utility strip without duplicate triggers or page-header overlap.
 */
export const ShellHeader: React.FC<ShellHeaderProps> = ({ onOpenCommandPalette, inert }) => {
  const { t } = useTranslation();
  const shortcutLabel = isMacPlatform() ? '⌘ K' : t('search.hints.shortcutLabel');
  return (
    <header
      aria-hidden={inert || undefined}
      className="fixed inset-x-0 top-0 z-50 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center justify-between border-b border-slate-800/70 bg-mystic-dark/90 px-3.5 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:relative md:inset-x-auto md:top-auto md:z-30 md:h-13 md:shrink-0 md:justify-end md:border-slate-800/50 md:bg-mystic-dark/75 md:px-6 md:pt-0"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent-cyan/35 to-transparent" />
      <div className="flex items-center gap-2.5 md:hidden">
        <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 shadow-inner">
          <Logo size={24} />
        </span>
        <p className="font-display text-sm font-bold tracking-wider text-white uppercase">DisinfoDesk</p>
      </div>
      <button
        type="button"
        data-command-palette-trigger="true"
        onClick={onOpenCommandPalette}
        tabIndex={inert ? -1 : undefined}
        aria-label={t('common.openCommandPalette')}
        aria-keyshortcuts="Control+K Meta+K"
        className={PALETTE_TRIGGER}
      >
        <Terminal size={18} aria-hidden="true" className="shrink-0 text-accent-cyan transition-transform group-hover:scale-105" />
        <kbd
          aria-hidden="true"
          className="hidden rounded border border-slate-700/90 bg-slate-950/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-300 md:inline-block"
        >
          {shortcutLabel}
        </kbd>
      </button>
    </header>
  );
};

const ALL_PAGES = NAV_GROUPS.flatMap<(typeof NAV_GROUPS)[number]['pages'][number]>(({ pages }) => pages);
/** In the order of `MOBILE_PAGES`, not of the menu. */
const PAGES = MOBILE_PAGES.flatMap((id) => ALL_PAGES.filter((page) => page.id === id));
const PRIMARY_PATHS = new Set(PAGES.map(({ path }) => path));

function isSecondaryRoute(pathname: string): boolean {
  if (pathname === '/') return false;
  for (const primary of PRIMARY_PATHS) {
    if (primary !== '/' && (pathname === primary || pathname.startsWith(`${primary}/`))) {
      return false;
    }
  }
  return true;
}

interface MobileNavigationProps {
  readonly isMenuOpen: boolean;
  readonly onToggleMenu: () => void;
  readonly menuButton: React.Ref<HTMLButtonElement>;
}

/**
 * Six-slot ergonomic mobile bottom dock (#224): the five primary destinations in canonical order
 * (Dashboard, Archive, Authors, Media, Generator) plus the sixth thumb-reachable Menu control.
 */
export const MobileNavigation: React.FC<MobileNavigationProps> = ({ isMenuOpen, onToggleMenu, menuButton }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const menuActive = isMenuOpen || isSecondaryRoute(pathname);
  const MenuIcon = isMenuOpen ? X : Menu;

  return (
    <nav
      aria-label={t('layout.quickNavigation')}
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-800/80 bg-mystic-dark/92 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgba(0,0,0,0.65)] backdrop-blur-2xl md:hidden"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent-cyan/40 to-transparent" />
      {PAGES.map(({ id, path, Icon }) => (
        <NavLink
          key={id}
          to={path}
          end={path === '/'}
          className={({ isActive }) => cn(DOCK_SLOT, isActive ? 'text-accent-cyan' : 'text-slate-300 hover:text-white')}
        >
          {({ isActive }) => (
            <>
              {isActive && <span aria-hidden="true" className="absolute top-0 left-1/2 h-[2px] w-7 -translate-x-1/2 rounded-full bg-accent-cyan shadow-[0_0_10px_rgba(6,182,212,0.75)]" />}
              {NAV_EMOJI[id]
                ? <span aria-hidden="true" className={cn('inline-block text-[18px] leading-none', ICON_FLOURISH[id])}>{NAV_EMOJI[id]}</span>
                : <Icon size={18} strokeWidth={isActive ? 2.25 : 1.85} aria-hidden="true" className={cn('shrink-0 transition-transform', isActive && 'drop-shadow-[0_0_6px_rgba(6,182,212,0.75)]')} />}
              <span className="max-w-full truncate text-inherit">{t(`nav.short.${id}`)}</span>
            </>
          )}
        </NavLink>
      ))}
      <button
        ref={menuButton}
        type="button"
        onClick={onToggleMenu}
        aria-expanded={isMenuOpen}
        aria-controls="mobile-nav-sheet"
        aria-haspopup="dialog"
        aria-label={t(isMenuOpen ? 'layout.closeMenu' : 'layout.openMenu')}
        className={cn(DOCK_SLOT, menuActive ? 'text-accent-cyan' : 'text-slate-300 hover:text-white')}
      >
        {menuActive && <span aria-hidden="true" className="absolute top-0 left-1/2 h-[2px] w-7 -translate-x-1/2 rounded-full bg-accent-cyan shadow-[0_0_10px_rgba(6,182,212,0.75)]" />}
        <MenuIcon size={18} strokeWidth={menuActive ? 2.25 : 1.85} aria-hidden="true" className={cn('shrink-0 transition-transform', menuActive && 'drop-shadow-[0_0_6px_rgba(6,182,212,0.75)]')} />
        <span aria-hidden="true" className="max-w-full truncate text-inherit">{t('nav.short.menu')}</span>
      </button>
    </nav>
  );
};
