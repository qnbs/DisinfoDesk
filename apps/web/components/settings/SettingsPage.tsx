import React, { useEffect, useRef } from 'react';
import {
  Settings as SettingsIcon,
  Cpu,
  Layout,
  Terminal,
  Shield,
  Zap,
  Brain,
  HardDrive,
  Activity,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, PageHeader } from '../ui/Common';
import { SettingsPageProvider, useSettingsPage } from './useSettingsPage';
import { NeuralEngineConfig } from './sections/NeuralEngineConfig';
import { InterfaceMatrix } from './sections/InterfaceMatrix';
import { DataSovereignty } from './sections/DataSovereignty';
import { SystemDiagnostics } from './sections/SystemDiagnostics';
import { PerformanceControls } from './sections/PerformanceControls';
import { BackupManager } from './sections/BackupManager';
import { AdvancedTools } from './sections/AdvancedTools';

const SettingsSidebar: React.FC = () => {
  const { activeTab, handleSetActiveTab } = useSettingsPage();
  const { t } = useTranslation();

  const tabs = [
    {
      id: 'GENERAL',
      label: t('settings.tabs.GENERAL'),
      icon: <Cpu size={16} />,
      color: 'text-blue-400',
    },
    {
      id: 'INTELLIGENCE',
      label: t('settings.tabs.INTELLIGENCE'),
      icon: <Brain size={16} />,
      color: 'text-purple-400',
    },
    {
      id: 'INTERFACE',
      label: t('settings.tabs.INTERFACE'),
      icon: <Layout size={16} />,
      color: 'text-cyan-400',
    },
    {
      id: 'PRIVACY',
      label: t('settings.tabs.PRIVACY'),
      icon: <Shield size={16} />,
      color: 'text-green-400',
    },
    {
      id: 'PERFORMANCE',
      label: 'Performance',
      icon: <Zap size={16} />,
      color: 'text-yellow-400',
    },
    {
      id: 'BACKUP',
      label: 'Backup',
      icon: <HardDrive size={16} />,
      color: 'text-orange-400',
    },
    {
      id: 'ADVANCED',
      label: 'Advanced',
      icon: <Terminal size={16} />,
      color: 'text-pink-400',
    },
    {
      id: 'SYSTEM',
      label: t('settings.tabs.SYSTEM'),
      icon: <Activity size={16} />,
      color: 'text-red-400',
    },
  ];

  return (
    <div className="flex md:flex-col overflow-x-auto md:overflow-x-visible gap-2 pb-4 md:pb-0 md:pr-6 md:w-64 flex-shrink-0 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
      <div className="hidden md:block mb-4 pl-2 text-[10px] font-bold text-slate-600 uppercase tracking-widest">
        {t('settings.sidebarConfig')}
      </div>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => handleSetActiveTab(tab.id)}
          className={`
            flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2.5 md:py-3 rounded-lg text-[10px] md:text-xs font-bold uppercase tracking-wide md:tracking-wider transition-all whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan shrink-0 min-w-max
            ${
              activeTab === tab.id
                ? 'bg-slate-800 text-white shadow-lg border-l-4 border-accent-cyan'
                : 'bg-transparent text-slate-500 border-l-4 border-transparent hover:bg-slate-900/50 hover:text-slate-300'
            }
          `}
        >
          <span className={activeTab === tab.id ? tab.color : 'text-slate-600'}>
            {tab.icon}
          </span>
          <span className="block">{tab.label}</span>
        </button>
      ))}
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
          <h3 className="text-xl font-bold text-white mb-6">{t('settings.generalTitle')}</h3>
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
    case 'PERFORMANCE':
      return <PerformanceControls />;
    case 'BACKUP':
      return <BackupManager />;
    case 'ADVANCED':
      return <AdvancedTools />;
    case 'SYSTEM':
      return <SystemDiagnostics />;
    default:
      return null;
  }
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
    <div className="mt-8 bg-black rounded-xl border border-slate-800/80 overflow-hidden font-mono text-[10px] shadow-2xl relative max-w-5xl mx-auto">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 pointer-events-none" />
      <div className="flex items-center justify-between bg-slate-900/90 px-4 py-2 border-b border-slate-800">
        <div className="flex items-center gap-2 text-slate-500 font-bold uppercase tracking-widest">
          <Terminal size={12} /> {t('settings.labels.systemOutputStream')}
        </div>
        <div className="flex gap-1.5">
          <div className="w-2 h-2 rounded-full bg-slate-700" />
          <div className="w-2 h-2 rounded-full bg-slate-700" />
        </div>
      </div>
      <div
        ref={scrollRef}
        className="h-32 overflow-y-auto p-4 space-y-1 text-slate-400 scrollbar-thin scrollbar-thumb-slate-800 relative z-10"
      >
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 hover:bg-white/5 px-1 rounded">
            <span className="text-slate-600 opacity-60">[{log.timestamp}]</span>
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
        <div className="text-accent-cyan animate-pulse">_</div>
      </div>
    </div>
  );
};

export const Settings: React.FC = () => {
  const { t } = useTranslation();

  return (
    <SettingsPageProvider>
      <div className="max-w-6xl mx-auto animate-fade-in pb-20">
        <PageHeader
          title={t('settings.headerTitle')}
          subtitle={t('settings.headerSubtitle')}
          icon={SettingsIcon}
          status={t('settings.headerStatus')}
          visualizerState="IDLE"
        />

        <Card className="min-h-[600px] flex flex-col md:flex-row p-0 overflow-hidden bg-slate-950/80 backdrop-blur-xl border-slate-800 shadow-2xl relative mt-6">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] opacity-5 pointer-events-none" />

          <div className="border-b md:border-b-0 md:border-r border-slate-800 p-6 bg-slate-900/30 w-full md:w-64 shrink-0 relative z-10">
            <SettingsSidebar />
          </div>

          <div className="flex-1 p-6 md:p-10 overflow-y-auto bg-[#0a0f18]/60 relative z-10">
            <SettingsContent />
          </div>
        </Card>

        <LogTerminal />
      </div>
    </SettingsPageProvider>
  );
};

export default Settings;
