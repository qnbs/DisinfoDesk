import React, { useRef } from 'react';
import { Book, FileCode, FileText, HelpCircle, Shield } from 'lucide-react';
import type { HelpTab } from './useHelpContent';

interface HelpNavigationProps {
  readonly activeTab: HelpTab;
  readonly labels: Record<HelpTab, string>;
  readonly tablistLabel: string;
  readonly onSelect: (tab: HelpTab) => void;
}

const HELP_TABS: readonly { id: HelpTab; icon: React.ReactNode }[] = [
  { id: 'GUIDE', icon: <Book size={16} aria-hidden="true" /> },
  { id: 'DANGER_LEVELS', icon: <Shield size={16} aria-hidden="true" /> },
  { id: 'GLOSSARY', icon: <FileText size={16} aria-hidden="true" /> },
  { id: 'DOCS', icon: <FileCode size={16} aria-hidden="true" /> },
  { id: 'FAQ', icon: <HelpCircle size={16} aria-hidden="true" /> },
];

const KEY_OFFSETS: Record<string, number> = {
  ArrowRight: 1,
  ArrowLeft: -1,
};

function resolveNextTabIndex(key: string, currentIndex: number, total: number): number | null {
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  const offset = KEY_OFFSETS[key];
  return offset !== undefined ? (currentIndex + offset + total) % total : null;
}

/**
 * Accessible Help tablist with visible labels at all viewport sizes (including 320px/390px mobile)
 * and standard WAI-ARIA Left/Right/Home/End keyboard navigation (#382).
 */
export const HelpNavigation: React.FC<HelpNavigationProps> = ({
  activeTab,
  labels,
  tablistLabel,
  onSelect,
}) => {
  const tabRefs = useRef<Partial<Record<HelpTab, HTMLButtonElement | null>>>({});

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const nextIndex = resolveNextTabIndex(event.key, index, HELP_TABS.length);
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = HELP_TABS[nextIndex].id;
    onSelect(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 bottom-2 z-10 w-8 bg-gradient-to-l from-slate-950 to-transparent md:hidden"
      />
      <div
        role="tablist"
        aria-label={tablistLabel}
        className="scrollbar-hide mb-8 flex gap-1.5 overflow-x-auto border-b border-slate-800/50 pb-2 md:flex-wrap md:gap-2 md:overflow-visible"
      >
        {HELP_TABS.map((tab, index) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={`help-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={isActive ? `help-panel-${tab.id}` : undefined}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onSelect(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`group relative flex min-h-11 shrink-0 items-center gap-1.5 rounded-t-lg px-3 py-2.5 text-xs font-bold tracking-wide whitespace-nowrap uppercase outline-none transition-all focus-visible:ring-2 focus-visible:ring-accent-cyan md:gap-2 md:px-3.5 md:py-3 xl:px-5 xl:tracking-wider ${
                isActive
                  ? 'border-b-2 border-accent-cyan bg-slate-900/80 text-accent-cyan'
                  : 'text-slate-400 hover:bg-slate-800/30 hover:text-white'
              }`}
            >
              <span className={`relative z-10 transition-transform motion-reduce:transition-none ${isActive ? 'scale-110' : ''}`}>
                {tab.icon}
              </span>
              <span className="relative z-10">{labels[tab.id]}</span>
              {isActive && <div aria-hidden="true" className="absolute inset-0 animate-pulse-slow bg-accent-cyan/5 motion-reduce:animate-none" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
