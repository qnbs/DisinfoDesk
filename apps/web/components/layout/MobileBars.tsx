import React from 'react';
import { Menu, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { cn } from '../ui/Common';
import { MOBILE_PAGES, NAV_GROUPS } from './navigation';

const BUTTON = 'flex h-12 w-12 items-center justify-center rounded-lg text-slate-300 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-accent-cyan';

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
    <header className="fixed inset-x-0 top-0 z-60 flex h-14 items-center justify-between border-b border-slate-800 bg-slate-950 px-4 md:hidden">
      <p className="font-semibold text-white">DisinfoDesk</p>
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

const PAGES = NAV_GROUPS.flatMap<(typeof NAV_GROUPS)[number]['pages'][number]>(({ pages }) => pages).filter(({ id }) => MOBILE_PAGES.includes(id));

export const MobileNavigation: React.FC = () => {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('layout.quickNavigation')} className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-slate-800 bg-slate-950 md:hidden">
      {PAGES.map(({ id, path, Icon }) => (
        <NavLink
          key={id}
          to={path}
          end={path === '/'}
          className={({ isActive }) => cn('flex flex-1 flex-col items-center justify-center gap-1 px-1 text-center text-xs', isActive ? 'text-accent-cyan' : 'text-slate-300')}
        >
          <Icon size={20} aria-hidden="true" /> {t(`nav.${id}`)}
        </NavLink>
      ))}
    </nav>
  );
};
