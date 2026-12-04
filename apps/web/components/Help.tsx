
import React, {
  useState, useMemo, createContext, useContext
} from 'react';
import { useHelpContent, type HelpTab } from './help/useHelpContent';
import { HelpNavigation } from './help/HelpNavigation';

import { useTranslation } from 'react-i18next';
import {
  ChevronDown, Shield, Activity, Brain, Network, Search,
  Layers, CheckCircle2, ArrowUpRight, Binary,
} from 'lucide-react';
import {
  Card, Button, Badge, PageHeader
} from './ui/Common';
import { useNavigate } from 'react-router-dom';
import { APP_BUILD_DATE, APP_BUILD_SHA, APP_VERSION } from '@/config/appInfo';

// --- 1. Logic Hook ---

const useHelpLogic = () => {
  const { t } = useTranslation();
  const data = useHelpContent();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<HelpTab>('GUIDE');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  
  // Doc View State
  const [activeDocSection, setActiveDocSection] = useState<string>('CORE');
  
  // Guide State
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  // Threat Matrix State (supports hover preview + persistent tap/keyboard selection)
  const [hoveredThreat, setHoveredThreat] = useState<string | null>(null);
  const [selectedThreat, setSelectedThreat] = useState<string | null>(null);

  const filteredGlossary = useMemo(() => {
    return data.glossary.filter(item => 
      item.term.toLowerCase().includes(searchTerm.toLowerCase()) || 
      item.definition.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data.glossary, searchTerm]);

  const toggleFAQ = (index: number) => {
    setExpandedFAQ(expandedFAQ === index ? null : index);
  };

  const toggleStep = (id: number) => {
      setCompletedSteps(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  };

  const navigateTo = (path: string) => navigate(path);

  return {
    t,
    activeTab,
    setActiveTab,
    searchTerm,
    setSearchTerm,
    expandedFAQ,
    toggleFAQ,
    data,
    filteredGlossary,
    activeDocSection, 
    setActiveDocSection,
    completedSteps,
    toggleStep,
    hoveredThreat, 
    setHoveredThreat,
    selectedThreat,
    setSelectedThreat,
    navigateTo
  };
};

// --- 2. Context ---

type HelpContextType = ReturnType<typeof useHelpLogic>;
const HelpContext = createContext<HelpContextType | undefined>(undefined);

const useHelp = () => {
  const context = useContext(HelpContext);
  if (!context) throw new Error('useHelp must be used within a HelpProvider');
  return context;
};

// --- 3. Provider ---

const HelpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const value = useHelpLogic();
  return <HelpContext.Provider value={value}>{children}</HelpContext.Provider>;
};

// --- 4. Sub-Components ---

const ConnectedHelpNavigation: React.FC = () => {
  const { activeTab, setActiveTab, data, t } = useHelp();
  return (
    <HelpNavigation
      activeTab={activeTab}
      labels={data.tabs}
      tablistLabel={t('help.pageTitle')}
      onSelect={setActiveTab}
    />
  );
};

// --- DOCS VIEW ---

const DocumentationView: React.FC = () => {
  const { data, activeDocSection, setActiveDocSection, t } = useHelp();
  
  const currentSection = data.docs.find(d => d.id === activeDocSection);

  return (
    <div className="flex flex-col md:flex-row gap-8 animate-fade-in min-h-[600px]">
      {/* Sidebar / TOC */}
      <div className="w-full md:w-64 shrink-0 space-y-2">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 pl-2 flex items-center gap-2">
          <Layers size={12} /> {t('help.moduleIndex')}
        </div>
        {data.docs.map(doc => (
          <button
            key={doc.id}
            onClick={() => setActiveDocSection(doc.id)}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wider text-left transition-all
              ${activeDocSection === doc.id 
                ? 'bg-slate-800 text-white border-l-4 border-accent-cyan shadow-lg' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'}
            `}
          >
            <span className={activeDocSection === doc.id ? 'text-accent-cyan scale-110' : 'text-slate-400'}>
              {doc.icon}
            </span>
            {doc.title}
          </button>
        ))}
        
        <div className="appearance-dark-island mt-8 p-4 bg-slate-950 rounded-xl border border-slate-800 text-[10px] text-slate-400 font-mono">
          <div className="font-bold text-slate-400 mb-2 flex justify-between items-center">
              {t('help.buildInfo')}
              <Binary size={10} />
          </div>
          <div>v{APP_VERSION}</div>
          <div className="mt-1 text-slate-400">{APP_BUILD_SHA} · {APP_BUILD_DATE}</div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 bg-slate-900/40 rounded-xl border border-slate-800 p-6 md:p-8 relative overflow-hidden backdrop-blur-sm">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none text-slate-400">
           {currentSection?.icon && React.cloneElement(currentSection.icon as React.ReactElement<Record<string, unknown>>, { size: 200 })}
        </div>
        
        {currentSection && (
          <div className="relative z-10 animate-fade-in">
            <h2 className="text-2xl font-black text-white mb-8 border-b border-slate-800 pb-4 flex items-center gap-3">
              <span className="text-accent-cyan p-2 bg-accent-cyan/10 rounded-lg border border-accent-cyan/20">{currentSection.icon}</span>
              {currentSection.title}
            </h2>
            
            <div className="space-y-10">
              {currentSection.content.map((block, idx) => (
                <div key={idx} className="group">
                  <h3 className="text-sm font-bold text-slate-200 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-accent-purple rounded-full shadow-[0_0_5px_purple]"></div>
                    {block.subtitle}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-3xl mb-4 font-sans border-l-2 border-slate-800 pl-4 group-hover:border-accent-cyan/50 transition-colors">
                    {block.text}
                  </p>
                  {block.codeSnippet && (
                      <div className="appearance-dark-island bg-slate-950 rounded-lg p-4 font-mono text-xs text-green-400 border border-slate-800 relative group-hover:border-slate-700 transition-colors">
                          <div className="absolute top-2 right-2 text-[9px] text-slate-400">TSX</div>
                          <code>{block.codeSnippet}</code>
                      </div>
                  )}
                  {block.details && (
                    <ul className="grid gap-2 pl-4 ml-1">
                      {block.details.map((detail, dIdx) => (
                        <li key={dIdx} className="text-xs text-slate-400 font-mono flex items-start gap-2">
                          <span className="text-accent-cyan mt-0.5">{'>'}</span>
                          {detail}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const GuideView: React.FC = () => {
  const { data, completedSteps, toggleStep, t } = useHelp();
  
  const allComplete = completedSteps.length === data.guide.steps.length;

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="text-center mb-10">
          <p className="text-slate-400 max-w-lg mx-auto font-mono text-sm leading-relaxed bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <span className="text-accent-cyan font-bold">{'>'} SYSTEM_MESSAGE:</span> {data.guide.intro}
          </p>
          <div className="mt-6 flex justify-center">
              <Badge label={`${completedSteps.length} / ${data.guide.steps.length} SYNCED`} className={allComplete ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-slate-800 text-slate-400'} />
          </div>
      </div>

      <div className="grid gap-4">
        {data.guide.steps.map((step) => {
          const isComplete = completedSteps.includes(step.id);
          return (
            <button 
                key={step.id} 
                type="button"
                aria-pressed={isComplete}
                onClick={() => toggleStep(step.id)}
                className={`
                    relative flex w-full items-center gap-4 sm:gap-6 p-5 sm:p-6 rounded-xl border text-left transition-all duration-300 cursor-pointer group select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan
                    ${isComplete 
                        ? 'bg-green-950/10 border-green-500/30' 
                        : 'bg-slate-900/60 border-slate-800 hover:border-accent-cyan/50 hover:bg-slate-900 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)]'}
                `}
            >
                <div className={`
                    w-12 h-12 rounded-full flex items-center justify-center border shrink-0 transition-all
                    ${isComplete 
                        ? 'bg-green-500 text-black border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.5)]' 
                        : 'bg-slate-950 border-slate-700 text-slate-400 group-hover:text-accent-cyan group-hover:border-accent-cyan'}
                `}>
                    {isComplete ? <CheckCircle2 size={24} aria-hidden="true" /> : step.icon}
                </div>
                
                <div className="flex-1 relative z-10 min-w-0">
                    <span className={`block text-base sm:text-lg font-bold mb-1 transition-colors ${isComplete ? 'text-green-400 line-through decoration-green-500/50' : 'text-white group-hover:text-accent-cyan'}`}>
                        {step.title}
                    </span>
                    <span className={`block text-sm leading-relaxed transition-opacity ${isComplete ? 'text-green-400/80' : 'text-slate-400'}`}>
                        {step.desc}
                    </span>
                </div>

                <div className={`shrink-0 text-xs font-bold uppercase tracking-widest font-mono ${isComplete ? 'text-green-500' : 'text-slate-400 group-hover:text-slate-400'}`}>
                  {isComplete ? t('help.guide.verified') : `STEP_0${step.id}`}
                </div>
                
                {/* Progress bar line for uncompleted */}
                {!isComplete && (
                    <div aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 bg-accent-cyan/50 w-0 group-hover:w-full transition-all duration-700 ease-out motion-reduce:transition-none"></div>
                )}
            </button>
          )
        })}
      </div>

      {allComplete && (
          <div className="text-center p-8 border border-green-500/30 bg-green-500/5 rounded-xl animate-fade-in-up backdrop-blur-sm">
              <h3 className="text-green-400 font-bold text-lg mb-2 flex items-center justify-center gap-2"><CheckCircle2 aria-hidden="true"/> {t('help.guide.trainingComplete')}</h3>
              <p className="text-slate-400 text-sm font-mono">{t('help.guide.trainingCompleteDesc')}</p>
          </div>
      )}
    </div>
  );
};

const DangerMatrixView: React.FC = () => {
  const { data, hoveredThreat, setHoveredThreat, selectedThreat, setSelectedThreat, t } = useHelp();
  const activeKey = hoveredThreat ?? selectedThreat;
  const activeProtocol = activeKey ? data.dangerProtocols[activeKey as keyof typeof data.dangerProtocols] : null;

  return (
    <div className="space-y-8 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(Object.keys(data.dangerProtocols) as Array<keyof typeof data.dangerProtocols>).map((key) => {
            const info = data.dangerProtocols[key];
            const isSelected = selectedThreat === key;
            const isActive = activeKey === key;
            
            return (
            <button 
                key={key} 
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedThreat(isSelected ? null : key)}
                onMouseEnter={() => setHoveredThreat(key)}
                onMouseLeave={() => setHoveredThreat(null)}
                onFocus={() => setHoveredThreat(key)}
                onBlur={() => setHoveredThreat(null)}
                className={`
                    p-6 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden group outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan
                    ${isActive ? `${info.border} ${info.bg} scale-[1.02] z-10 shadow-2xl` : 'bg-slate-900/50 border-slate-800 hover:border-slate-600'}
                `}
            >
                <span className={`text-xs font-bold mb-2 uppercase tracking-widest ${info.color} flex items-center gap-2`}>
                    <Shield size={14} aria-hidden="true" className={isActive ? 'animate-pulse motion-reduce:animate-none' : ''} /> {key}
                </span>
                <span className="block text-xl font-black text-white mb-4">{info.label}</span>
                <div className={`h-1 w-full rounded-full bg-current opacity-20 ${info.color}`}>
                    <div className={`h-full bg-current ${isActive ? 'w-full' : 'w-1/2'} transition-all duration-500 motion-reduce:transition-none`}></div>
                </div>
                
                {isActive && <div aria-hidden="true" className="absolute inset-0 bg-white/5 animate-pulse-slow motion-reduce:animate-none pointer-events-none"></div>}
            </button>
            )
        })}
        </div>

        {/* Dynamic Protocol Monitor */}
        <Card className="min-h-[140px] flex flex-col p-6 sm:p-8 border-t-4 transition-all duration-300 relative overflow-hidden bg-slate-950" contentClassName="flex flex-1 items-center justify-center" style={{ borderColor: activeKey ? '#3b82f6' : '#1e293b' }}>
            <div className="absolute inset-0 texture-weave opacity-5"></div>
            {activeProtocol ? (
                <div role="status" aria-live="polite" className="relative z-10 text-center animate-fade-in max-w-2xl">
                    <div className={`text-xs font-mono uppercase tracking-[0.2em] mb-3 ${activeProtocol.color} border border-current px-2 py-1 inline-block rounded`}>
                      {t('help.protocol.activeProtocol')}: {activeProtocol.protocol}
                    </div>
                    <p className="text-lg text-slate-200 font-medium leading-relaxed">{activeProtocol.desc}</p>
                </div>
            ) : (
                <div className="relative z-10 text-slate-400 font-mono text-xs uppercase tracking-widest flex items-center gap-2 animate-pulse motion-reduce:animate-none">
                  <Activity size={16} aria-hidden="true" /> {t('help.protocol.awaitingInput')}
                </div>
            )}
        </Card>
    </div>
  );
};

const GlossaryView: React.FC = () => {
  const { searchTerm, setSearchTerm, filteredGlossary, navigateTo, t } = useHelp();
  
  return (
    <div className="animate-fade-in space-y-6">
      <div className="relative max-w-2xl mx-auto group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-accent-cyan to-accent-purple rounded-xl opacity-30 group-hover:opacity-70 blur transition duration-500"></div>
        <div className="relative">
            <Search aria-hidden="true" className="absolute left-4 top-3.5 text-slate-400" size={16} />
            <input 
            type="text" 
            aria-label={t('help.glossary.filterTerminology')}
            placeholder={t('help.glossary.filterTerminology')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-white pl-12 pr-4 py-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan transition-all text-sm font-mono shadow-xl placeholder-slate-400"
            />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredGlossary.length > 0 ? (
          filteredGlossary.map((item, idx) => (
            <div key={idx} className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 hover:border-accent-cyan/30 transition-all hover:shadow-lg group flex flex-col h-full hover:-translate-y-1 duration-300">
              <div className="flex justify-between items-start mb-3">
                <h4 className="text-base font-bold text-accent-cyan group-hover:text-white transition-colors font-mono">{item.term}</h4>
                <span className="text-[9px] bg-slate-950 border border-slate-800 text-slate-400 px-2 py-1 rounded uppercase tracking-wider font-bold">
                  {item.category}
                </span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed mb-4 flex-1 border-t border-slate-800/50 pt-2">
                {item.definition}
              </p>
              
              {item.relatedRoute && (
                  <button 
                    onClick={() => navigateTo(item.relatedRoute!)}
                    className="mt-auto w-full py-2 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest bg-slate-950 hover:bg-accent-cyan/10 border border-slate-800 hover:border-accent-cyan/30 text-slate-400 hover:text-accent-cyan rounded-lg transition-all"
                  >
                        {t('help.glossary.jumpToModule')} <ArrowUpRight size={12} />
                  </button>
              )}
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12 text-slate-400">
             <div className="bg-slate-900/50 inline-block p-4 rounded-full mb-4 border border-slate-800">
                <Search size={32} className="opacity-50" />
             </div>
             <p className="font-mono text-xs uppercase tracking-widest">{t('help.glossary.noMatchesFound')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const FAQView: React.FC = () => {
  const { data, expandedFAQ, toggleFAQ, navigateTo, t } = useHelp();
  
  return (
    <div className="animate-fade-in space-y-3 max-w-3xl mx-auto">
      {data.faq.map((item, idx) => (
        <div key={idx} className={`bg-slate-900/50 border rounded-xl overflow-hidden transition-all duration-300 ${expandedFAQ === idx ? 'border-accent-cyan/50 bg-slate-900 shadow-[0_0_20px_rgba(6,182,212,0.1)]' : 'border-slate-800 hover:border-slate-700'}`}>
          <button
            onClick={() => toggleFAQ(idx)}
            aria-expanded={expandedFAQ === idx}
            aria-controls={`faq-answer-${idx}`}
            className="w-full flex justify-between items-center p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan group"
          >
            <div className="flex items-center gap-3">
                <div className={`w-1.5 h-1.5 rounded-full ${expandedFAQ === idx ? 'bg-accent-cyan shadow-[0_0_5px_cyan]' : 'bg-slate-600'}`}></div>
                <span className={`font-bold text-sm ${expandedFAQ === idx ? 'text-white' : 'text-slate-300 group-hover:text-white'} transition-colors`}>{item.q}</span>
            </div>
            <div className="flex items-center gap-3">
                <Badge label={item.complexity} className="text-[8px] bg-slate-950 border-slate-800 text-slate-400" />
                <ChevronDown 
                size={16} 
                className={`text-slate-400 transition-transform duration-300 ${expandedFAQ === idx ? 'rotate-180 text-accent-cyan' : ''}`} 
                />
            </div>
          </button>
          
          {/* Animating grid rows from 0fr to 1fr opens the panel to the answer's own height, so no answer is cut off. */}
          <div
            id={`faq-answer-${idx}`}
            aria-hidden={expandedFAQ !== idx}
            className={`
            grid transition-all duration-300 ease-in-out
            ${expandedFAQ === idx ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}
          `}>
            <div className="overflow-hidden">
              <div className="p-5 pt-0 text-sm text-slate-400 leading-relaxed border-t border-slate-800/50 mt-2 font-medium pl-9">
                {item.a}
              </div>
            </div>
          </div>
        </div>
      ))}

      <div className="mt-12 p-6 rounded-xl bg-gradient-to-r from-slate-950 to-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg group">
         <div className="flex items-center gap-4">
           <div className="p-3 bg-slate-900 rounded-full border border-slate-800 group-hover:border-accent-purple/50 transition-colors">
              <Brain size={24} className="text-accent-purple" />
           </div>
           <div>
             <h4 className="font-bold text-white mb-1 text-sm">{t('help.faq.requireAdvancedAnalysis')}</h4>
             <p className="text-xs text-slate-400">{t('help.faq.drVeritasReady')}</p>
           </div>
         </div>
         <Button 
            variant="secondary" 
            icon={<Brain size={16} />} 
            onClick={() => navigateTo('/chat')}
            className="text-xs border-slate-700 hover:border-accent-purple hover:text-white"
        >
           {t('help.faq.initiateUplink')}
         </Button>
      </div>
    </div>
  );
};

// --- 5. Main Component ---

export const Help: React.FC = () => {
  const { t } = useTranslation();
  return (
    <HelpProvider>
      <div className="max-w-7xl mx-auto pb-20 pt-4">
        <PageHeader 
            title={t('help.pageTitle')}
            subtitle={t('help.pageSubtitle')}
            icon={Network}
        />
        
        <ConnectedHelpNavigation />
        
        <ContentSwitcher />
        
        <div className="mt-16 text-center border-t border-slate-800 pt-8 opacity-50 hover:opacity-100 transition-opacity">
           <p className="text-[10px] text-slate-400 font-mono uppercase tracking-[0.2em]">
             {t('help.quote')}
           </p>
        </div>
      </div>
    </HelpProvider>
  );
};

const ContentSwitcher: React.FC = () => {
  const { activeTab } = useHelp();
  const renderPanel = () => {
    switch (activeTab) {
      case 'GUIDE': return <GuideView />;
      case 'DANGER_LEVELS': return <DangerMatrixView />;
      case 'GLOSSARY': return <GlossaryView />;
      case 'FAQ': return <FAQView />;
      case 'DOCS': return <DocumentationView />;
      default: return <GuideView />;
    }
  };
  return (
    <div
      role="tabpanel"
      id={`help-panel-${activeTab}`}
      aria-labelledby={`help-tab-${activeTab}`}
      className="min-h-[500px]"
    >
      {renderPanel()}
    </div>
  );
};

export default Help;
