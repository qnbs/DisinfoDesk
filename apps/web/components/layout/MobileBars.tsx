import React from 'react';
import { Menu, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { cn } from '../ui/Common';
import { ICON_FLOURISH, MOBILE_PAGES, NAV_EMOJI, NAV_GROUPS } from './navigation';

const BUTTON = 'flex h-12 w-12 items-center justify-center rounded-lg text-slate-300 outline-none transition-colors hover:text-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan';

interface MobileHeaderProps {
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  onSearch: () => void;
  menuButton: React.Ref<HTMLButtonElement>;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({ isMenuOpen, onToggleMenu, onSearch, menuButton }) => {
  const { t } = useTranslation();
  const MenuIcon = isMenuOpen ? X : Menu;
  return (
    <header className="fixed inset-x-0 top-0 z-60 flex h-14 items-center justify-between border-b border-slate-800/70 bg-mystic-dark/85 px-4 backdrop-blur-xl md:hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-accent-cyan/30 to-transparent" />
      <p className="font-display font-bold tracking-tight text-white uppercase">DisinfoDesk</p>
      <div className="flex">
        <button type="button" onClick={onSearch} aria-label={t('common.openSearch')} className={BUTTON}><Search size={20} aria-hidden="true" /></button>
        <button
          ref={menuButton}
          type="button"
          onClick={onToggleMenu}
          aria-expanded={isMenuOpen}
          aria-controls="nav-sidebar"
          aria-label={t(isMenuOpen ? 'layout.closeMenu' : 'layout.openMenu')}
          className={BUTTON}
        >
          <MenuIcon size={20} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};

const ALL_PAGES = NAV_GROUPS.flatMap<(typeof NAV_GROUPS)[number]['pages'][number]>(({ pages }) => pages);
/** In the order of `MOBILE_PAGES`, not of the menu. */
const PAGES = MOBILE_PAGES.flatMap((id) => ALL_PAGES.filter((page) => page.id === id));

export const MobileNavigation: React.FC = () => {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('layout.quickNavigation')}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/[0.06] bg-mystic-dark/85 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_30px_rgba(0,0,0,0.6)] backdrop-blur-2xl md:hidden"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-600/40 to-transparent" />
      {PAGES.map(({ id, path, Icon }) => (
        <NavLink
          key={id}
          to={path}
          end={path === '/'}
          className={({ isActive }) => cn(
            'group relative flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-center text-[11px] leading-tight outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent-cyan focus-visible:ring-inset',
            isActive ? 'text-accent-cyan' : 'text-slate-300',
          )}
        >
          {({ isActive }) => (
            <>
              {isActive && <span aria-hidden="true" className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-accent-cyan shadow-[0_0_10px_rgba(6,182,212,0.6)]" />}
              {NAV_EMOJI[id]
                ? <span aria-hidden="true" className={cn('inline-block text-lg leading-none', ICON_FLOURISH[id])}>{NAV_EMOJI[id]}</span>
                : <Icon size={20} aria-hidden="true" className={cn('transition-transform', isActive && 'drop-shadow-[0_0_6px_rgba(6,182,212,0.7)]')} />}
              <span className="max-w-full truncate text-inherit">{t(`nav.short.${id}`)}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};
