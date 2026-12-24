import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  Settings as SettingsIcon,
  Cpu,
  Layout,
  Terminal,
  Shield,
  Brain,
  Activity,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SETTINGS_TABS, type SettingsTab } from '../../config/settingsTabs';
import { Card, PageHeader } from '../ui/Common';
import { SettingsPageProvider, useSettingsPage } from './useSettingsPage';
import { NeuralEngineConfig } from './sections/NeuralEngineConfig';
import { InterfaceMatrix } from './sections/InterfaceMatrix';
import { DataSovereignty } from './sections/DataSovereignty';
import { SystemDiagnostics } from './sections/SystemDiagnostics';
import { hasSignInReturn } from '../../services/openRouter/signIn';
import { useSettingsRouteCommands } from '../../hooks/useWorkspaceRouteCommands';

const TAB_LOOK: Record<SettingsTab, { icon: React.ReactNode; color: string }> = {
  GENERAL: { icon: <Cpu size={16} aria-hidden="true" />, color: 'text-blue-400' },
  INTELLIGENCE: { icon: <Brain size={16} aria-hidden="true" />, color: 'text-purple-400' },
  INTERFACE: { icon: <Layout size={16} aria-hidden="true" />, color: 'text-cyan-400' },
  PRIVACY: { icon: <Shield size={16} aria-hidden="true" />, color: 'text-green-400' },
  SYSTEM: { icon: <Activity size={16} aria-hidden="true" />, color: 'text-red-400' },
};

const DESKTOP_MEDIA = '(min-width: 768px)';

const subscribeDesktop = (onChange: () => void) => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const mq = window.matchMedia(DESKTOP_MEDIA);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};

const getIsDesktop = () => {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(DESKTOP_MEDIA).matches;
};

const HORIZONTAL_KEY_OFFSET: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
const VERTICAL_KEY_OFFSET: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

const getNextSettingsTab = (current: SettingsTab, key: string, vertical: boolean): SettingsTab | null => {
  if (key === 'Home') return SETTINGS_TABS[0];
  if (key === 'End') return SETTINGS_TABS[SETTINGS_TABS.length - 1];
  const map = vertical ? VERTICAL_KEY_OFFSET : HORIZONTAL_KEY_OFFSET;
  const offset = map[key];
  if (offset === undefined) return null;
  const idx = SETTINGS_TABS.indexOf(current);
  return SETTINGS_TABS[(idx + offset + SETTINGS_TABS.length) % SETTINGS_TABS.length];
};

const SettingsSidebar: React.FC = () => {
  const { activeTab, handleSetActiveTab } = useSettingsPage();
  const { t } = useTranslation();
  const isDesktop = useSyncExternalStore(subscribeDesktop, getIsDesktop, () => false);
  const tabRefs = useRef<Partial<Record<SettingsTab, HTMLButtonElement | null>>>({});

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: SettingsTab) => {
    const next = getNextSettingsTab(current, e.key, isDesktop);
    if (!next) return;
    e.preventDefault();
    handleSetActiveTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <div>
      <div className="hidden md:block mb-4 pl-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
        {t('settings.sidebarConfig')}
      </div>
      <div
        role="tablist"
        aria-label={t('settings.sidebarConfig')}
        aria-orientation={isDesktop ? 'vertical' : 'horizontal'}
        className="flex md:flex-col overflow-x-auto md:overflow-x-visible gap-2 pb-2 md:pb-0 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent"
      >
      {SETTINGS_TABS.map((tab) => {
        const isActive = activeTab === tab;
        const tabKey = tab.toLowerCase();
        return (
          <button
            key={tab}
            ref={(el) => { tabRefs.current[tab] = el; }}
            id={`settings-tab-${tabKey}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={isActive ? `settings-panel-${tabKey}` : undefined}
            tabIndex={isActive ? 0 : -1}
            onClick={() => handleSetActiveTab(tab)}
            onKeyDown={(e) => handleTabKeyDown(e, tab)}
            className={`
              flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2.5 md:py-3 rounded-lg text-[10px] md:text-xs font-bold uppercase tracking-wide md:tracking-wider transition-all whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan shrink-0 min-w-max
              ${
                isActive
                  ? 'bg-slate-800 text-white shadow-lg border-l-4 border-accent-cyan'
                  : 'bg-transparent text-slate-400 border-l-4 border-transparent hover:bg-slate-900/50 hover:text-slate-300'
              }
            `}
          >
            <span className={isActive ? TAB_LOOK[tab].color : 'text-slate-400'}>
              {TAB_LOOK[tab].icon}
            </span>
            <span className="block">{t(`settings.tabs.${tab}`)}</span>
          </button>
        );
      })}
      </div>
    </div>
  );
};

const SettingsContent: React.FC = () => {
  const { activeTab } = useSettingsPage();
  const { t } = useTranslation();

  switch (activeTab) {
    case 'GENERAL':
      return (
        <div className="p-2">
          <h2 className="text-xl font-bold text-white mb-6">{t('settings.generalTitle')}</h2>
          <div className="space-y-6">
            <InterfaceMatrix />
            <DataSovereignty />
          </div>
        </div>
      );
    case 'INTELLIGENCE':
      return <NeuralEngineConfig />;
    case 'INTERFACE':
      return <InterfaceMatrix />;
    case 'PRIVACY':
      return <DataSovereignty />;
    case 'SYSTEM':
      return <SystemDiagnostics />;
    default:
      return null;
  }
};

const SettingsPanel: React.FC = () => {
  const { activeTab } = useSettingsPage();
  const tabKey = activeTab.toLowerCase();

  return (
    <div
      role="tabpanel"
      id={`settings-panel-${tabKey}`}
      aria-labelledby={`settings-tab-${tabKey}`}
      className="flex-1 min-w-0 p-6 md:p-10 overflow-y-auto bg-[var(--dd-color-glass)] relative z-10"
    >
      <SettingsContent />
    </div>
  );
};

const LogTerminal: React.FC = () => {
  const { logs } = useSettingsPage();
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [logs]);

  if (logs.length === 0) return null;

  return (
    <div className="appearance-dark-island mt-8 bg-black rounded-xl border border-slate-800/80 overflow-hidden font-mono text-[10px] shadow-2xl relative max-w-5xl mx-auto">
      <div className="absolute inset-0 texture-weave opacity-20 pointer-events-none" />
      <div className="flex items-center justify-between bg-slate-900/90 px-4 py-2 border-b border-slate-800">
        <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-widest">
          <Terminal size={12} aria-hidden="true" /> {t('settings.labels.systemOutputStream')}
        </div>
        <div className="flex gap-1.5">
          <div className="w-2 h-2 rounded-full bg-slate-700" />
          <div className="w-2 h-2 rounded-full bg-slate-700" />
        </div>
      </div>
      <div
        ref={scrollRef}
        role="region"
        aria-label={t('settings.labels.systemOutputStream')}
        // Reachable by keyboard, because it scrolls.
        tabIndex={0}
        className="h-32 overflow-y-auto p-4 space-y-1 text-slate-400 scrollbar-thin scrollbar-thumb-slate-800 relative z-10"
      >
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 hover:bg-white/5 px-1 rounded">
            <span className="text-slate-400">[{log.timestamp}]</span>
            <span
              className={
                log.type === 'error'
                  ? 'text-red-500 font-bold'
                  : log.type === 'success'
                    ? 'text-green-500'
                    : 'text-blue-400'
              }
            >
              {log.type.toUpperCase()}
            </span>
            <span className="text-slate-300 break-all">{log.message}</span>
          </div>
        ))}
        <div className="text-accent-cyan animate-pulse motion-reduce:animate-none">_</div>
      </div>
    </div>
  );
};

const SettingsCommandBridge: React.FC = () => {
  const { t } = useTranslation();
  const { activeTab, handleSetActiveTab } = useSettingsPage();
  useSettingsRouteCommands({
    t,
    activeTab,
    onSelectTab: handleSetActiveTab,
  });
  useEffect(() => {
    // Back from the sign-in at OpenRouter: the form that finishes it is on the first tab and under "Privacy".
    if (hasSignInReturn() && activeTab !== 'GENERAL') handleSetActiveTab('PRIVACY');
  }, [activeTab, handleSetActiveTab]);
  return null;
};

export const Settings: React.FC = () => {
  const { t } = useTranslation();

  return (
    <SettingsPageProvider>
      <SettingsCommandBridge />
      <div className="max-w-6xl mx-auto animate-fade-in pb-20">
        <PageHeader
          title={t('settings.headerTitle')}
          subtitle={t('settings.headerSubtitle')}
          icon={SettingsIcon}
        />

        <Card className="min-h-[600px] p-0 overflow-hidden bg-slate-950/80 backdrop-blur-xl border-slate-800 shadow-2xl relative mt-6">
          <div aria-hidden="true" className="absolute inset-0 texture-weave opacity-5 pointer-events-none" />
          <div className="flex min-h-[600px] flex-col md:flex-row">
            <div className="border-b md:border-b-0 md:border-r border-slate-800 p-4 md:p-6 bg-slate-900/30 w-full md:w-64 shrink-0 relative z-10">
              <SettingsSidebar />
            </div>
            <SettingsPanel />
          </div>
        </Card>

        <LogTerminal />
      </div>
    </SettingsPageProvider>
  );
};

export default Settings;
