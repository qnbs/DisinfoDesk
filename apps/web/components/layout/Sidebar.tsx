import React from 'react';
import { Download, GlobeLock, Search, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { APP_VERSION } from '@/config/appInfo';
import { cn } from '../ui/Common';
import { ICON_FLOURISH, NAV_EMOJI, NAV_GROUPS } from './navigation';

const LINK = 'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan';

function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
}

/** The mark of the app: the globe behind its lock, in a tile that lights up when pointed at. */
const Brand: React.FC = () => (
  <div className="hidden px-5 pt-6 pb-3 md:block">
    <div className="group flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-900 shadow-inner">
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-accent-cyan/15 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
        <GlobeLock size={20} aria-hidden="true" className="relative text-accent-cyan transition-colors group-hover:text-white" />
      </div>
      <p className="font-display text-lg leading-none font-bold tracking-tight text-white uppercase">DisinfoDesk</p>
    </div>
    <div aria-hidden="true" className="mt-4 h-px w-full bg-gradient-to-r from-slate-800 via-accent-cyan/30 to-slate-800" />
  </div>
);

interface NavItemProps {
  page: string;
  path: string;
  Icon: LucideIcon;
  onNavigate: () => void;
}

/** A page of the navigation. The current one carries a lit bar and a pulsing point. */
const NavItem: React.FC<NavItemProps> = ({ page, path, Icon, onNavigate }) => {
  const { t } = useTranslation();
  return (
    <NavLink
      to={path}
      end={path === '/'}
      onClick={onNavigate}
      className={({ isActive }) => cn(
        LINK,
        'group relative border transition-all duration-200',
        isActive
          ? 'border-accent-cyan/25 bg-accent-cyan/10 font-medium text-white shadow-[0_0_15px_rgba(6,182,212,0.12)]'
          : 'border-transparent text-slate-300 hover:border-slate-700/60 hover:bg-slate-800/50 hover:text-white',
      )}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span aria-hidden="true" className="absolute top-1/2 left-0 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-accent-cyan shadow-[0_0_10px_rgba(6,182,212,0.6)]" />
          )}
          <span aria-hidden="true" className="inline-flex w-[18px] shrink-0 justify-center transition-transform duration-300 group-hover:scale-110">
            {NAV_EMOJI[page]
              ? <span className={cn('inline-block text-base leading-none', ICON_FLOURISH[page])}>{NAV_EMOJI[page]}</span>
              : <Icon size={18} className={ICON_FLOURISH[page]} />}
          </span>
          {/* As in the original: display type, capitals, a little spacing. */}
          <span className={cn('flex-1 truncate font-display text-xs font-bold tracking-wide uppercase', isActive ? 'text-white' : 'text-inherit')}>{t(`nav.${page}`)}</span>
          {isActive && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-cyan shadow-[0_0_8px_rgba(6,182,212,0.9)]" />}
        </>
      )}
    </NavLink>
  );
};

interface SidebarProps {
  readonly onNavigate: () => void;
  /** Only while the browser offers to install the app. */
  readonly onInstall: (() => void) | null;
  /** Opens the app-wide Command Palette (#474). */
  readonly onSearch?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onNavigate, onInstall, onSearch }) => {
  const { t } = useTranslation();
  const shortcutLabel = isMacPlatform() ? '⌘ K' : t('search.hints.shortcutLabel');

  return (
    <nav
      id="nav-sidebar"
      aria-label={t('layout.mainNavigation')}
      className="relative hidden w-64 shrink-0 flex-col border-r border-slate-800/70 bg-mystic-dark/80 backdrop-blur-xl md:flex"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-accent-cyan/25 to-transparent" />
      <Brand />
      {onSearch && (
        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={onSearch}
            aria-label={t('common.openSearch')}
            aria-keyshortcuts="Control+K Meta+K"
            className="group flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/75 px-3 py-2 text-left font-mono text-xs text-slate-300 outline-none transition-all hover:border-accent-cyan/45 hover:bg-slate-900 hover:text-white focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Search size={14} aria-hidden="true" className="shrink-0 text-accent-cyan" />
              <span className="truncate">{t('search.hints.quickSearch')}</span>
            </span>
            <kbd className="shrink-0 rounded border border-slate-700 bg-slate-950/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
              {shortcutLabel}
            </kbd>
          </button>
        </div>
      )}
      <div className="flex-1 space-y-6 overflow-y-auto p-3 md:pt-2">
        {NAV_GROUPS.map(({ id, pages }) => (
          <div key={id} role="group" aria-labelledby={`nav-${id}`} className="space-y-0.5">
            <p id={`nav-${id}`} className="mb-1 px-3 font-mono text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">{t(`layout.groups.${id}`)}</p>
            {pages.map(({ id: page, path, Icon }) => <NavItem key={page} page={page} path={path} Icon={Icon} onNavigate={onNavigate} />)}
          </div>
        ))}
        {onInstall && (
          <button
            type="button"
            onClick={onInstall}
            className={cn(LINK, 'group w-full border border-accent-cyan/30 bg-gradient-to-r from-accent-cyan/10 to-accent-purple/10 text-slate-100 transition-colors hover:border-accent-cyan/60')}
          >
            <Download size={18} aria-hidden="true" className="text-accent-cyan group-hover:animate-bounce" /> {t('layout.install')}
          </button>
        )}
      </div>
      <p className="border-t border-slate-800/70 px-6 py-3 font-mono text-[11px] tracking-widest text-slate-400 uppercase">{t('layout.version', { version: APP_VERSION })}</p>
    </nav>
  );
};
