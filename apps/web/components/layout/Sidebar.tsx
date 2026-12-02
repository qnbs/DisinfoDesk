import React from 'react';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { APP_VERSION } from '@/config/appInfo';
import { cn } from '../ui/Common';
import { ICON_FLOURISH, NAV_EMOJI, NAV_GROUPS } from './navigation';

const LINK = 'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan';

interface SidebarProps {
  isOpen: boolean;
  onNavigate: () => void;
  /** Only while the browser offers to install the app. */
  onInstall: (() => void) | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onNavigate, onInstall }) => {
  const { t } = useTranslation();
  return (
    <nav
      id="nav-sidebar"
      aria-label={t('layout.mainNavigation')}
      className={cn(
        'fixed inset-y-0 left-0 z-50 w-70 flex-col border-r border-slate-800 bg-slate-950 pt-14 md:static md:flex md:w-64 md:pt-0',
        isOpen ? 'flex' : 'hidden',
      )}
    >
      <p className="hidden px-6 pt-6 pb-2 text-lg font-semibold text-white md:block">DisinfoDesk</p>
      <div className="flex-1 space-y-6 overflow-y-auto p-3 md:pt-4">
        {NAV_GROUPS.map(({ id, pages }) => (
          <div key={id} role="group" aria-labelledby={`nav-${id}`}>
            <p id={`nav-${id}`} className="mb-1 px-3 text-xs font-medium text-slate-400">{t(`layout.groups.${id}`)}</p>
            {pages.map(({ id: page, path, Icon }) => (
              <NavLink
                key={page}
                to={path}
                end={path === '/'}
                onClick={onNavigate}
                className={({ isActive }) => cn(LINK, 'group', isActive ? 'bg-slate-800 font-medium text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white')}
              >
                {NAV_EMOJI[page]
                  ? <span aria-hidden="true" className={cn('inline-block w-[18px] shrink-0 text-center text-base leading-none', ICON_FLOURISH[page])}>{NAV_EMOJI[page]}</span>
                  : <Icon size={18} className={cn('shrink-0', ICON_FLOURISH[page])} aria-hidden="true" />}
                {' '}{t(`nav.${page}`)}
              </NavLink>
            ))}
          </div>
        ))}
        {onInstall && (
          <button type="button" onClick={onInstall} className={cn(LINK, 'w-full border border-slate-700 text-slate-200 hover:border-slate-500')}>
            <Download size={18} aria-hidden="true" /> {t('layout.install')}
          </button>
        )}
      </div>
      <p className="border-t border-slate-800 px-6 py-3 text-xs text-slate-400">{t('layout.version', { version: APP_VERSION })}</p>
    </nav>
  );
};
