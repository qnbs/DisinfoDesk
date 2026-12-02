import React from 'react';
import { Database, Feather, Film, Globe, MessageSquare, SearchCheck, Settings, ShieldAlert, Skull, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { cn } from '../ui/Common';

interface Command {
  id: string;
  to: string;
  Icon: LucideIcon;
  /** Border, text, hover light. Text shades are readable on the cards (`contrast.test.ts`). */
  tone: string;
}

/** The deck of the original console (#302), with the claim check in front: it is the main task of the app. */
const COMMANDS: readonly Command[] = [
  { id: 'check', to: '/factcheck', Icon: SearchCheck, tone: 'border-accent-cyan/50 text-accent-cyan hover:bg-cyan-950/40 hover:shadow-[0_0_24px_rgba(6,182,212,0.3)]' },
  { id: 'scan', to: '/dangerous', Icon: ShieldAlert, tone: 'border-red-500/30 text-red-400 hover:bg-red-950/30 hover:shadow-[0_0_20px_rgba(239,68,68,0.2)]' },
  { id: 'sim', to: '/virality', Icon: Globe, tone: 'border-orange-500/30 text-orange-400 hover:bg-orange-950/30 hover:shadow-[0_0_20px_rgba(249,115,22,0.2)]' },
  { id: 'uplink', to: '/chat', Icon: MessageSquare, tone: 'border-purple-500/30 text-accent-purple hover:bg-purple-950/30 hover:shadow-[0_0_20px_rgba(139,92,246,0.25)]' },
  { id: 'arch', to: '/archive', Icon: Database, tone: 'border-blue-500/30 text-blue-400 hover:bg-blue-950/30 hover:shadow-[0_0_20px_rgba(59,130,246,0.2)]' },
  { id: 'authors', to: '/authors', Icon: Feather, tone: 'border-cyan-500/30 text-cyan-300 hover:bg-cyan-950/30 hover:shadow-[0_0_20px_rgba(6,182,212,0.2)]' },
  { id: 'media', to: '/media', Icon: Film, tone: 'border-green-500/30 text-green-400 hover:bg-green-950/30 hover:shadow-[0_0_20px_rgba(34,197,94,0.2)]' },
  { id: 'fab', to: '/satire', Icon: Skull, tone: 'border-pink-500/30 text-pink-400 hover:bg-pink-950/30 hover:shadow-[0_0_20px_rgba(236,72,153,0.2)]' },
  { id: 'sys', to: '/settings', Icon: Settings, tone: 'border-slate-500/30 text-slate-300 hover:bg-slate-800/60' },
];

/**
 * Large tiles to every part of the app. They arrive one after the other and light up in their colour when pointed at.
 * The claim check takes two places where the deck has five columns, so both rows stay full. Five columns leave room
 * for long German labels such as "Bedrohungs-Scan"; labels may still hyphenate rather than spill into the next tile.
 */
export const CommandDeck: React.FC = () => {
  const { t } = useTranslation();
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {COMMANDS.map(({ id, to, Icon, tone }, index) => (
        <li key={id} className={cn('animate-fade-in-up opacity-0', index === 0 && 'col-span-2 sm:col-span-1 lg:col-span-2')} style={{ animationDelay: `${300 + index * 60}ms` }}>
          <Link
            to={to}
            className={cn(
              'group relative flex h-full min-h-28 flex-col items-center justify-center gap-1 rounded-xl border bg-slate-900/50 p-4 text-center outline-none backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent-cyan active:scale-[0.98]',
              tone,
            )}
          >
            <span aria-hidden="true" className="mb-1 rounded-full bg-slate-950 p-2.5 shadow-inner transition-transform duration-300 group-hover:scale-110">
              <Icon size={18} />
            </span>
            <span className="font-display text-xs font-bold tracking-wider uppercase [overflow-wrap:anywhere] hyphens-auto">{t(`dashboard.deck.${id}.label`)}</span>
            <span className="font-mono text-[10px] text-slate-400 [overflow-wrap:anywhere] hyphens-auto">{t(`dashboard.deck.${id}.sub`)}</span>
            <span aria-hidden="true" className="absolute top-0 left-0 h-2 w-2 border-t border-l border-current opacity-40 transition-opacity group-hover:opacity-100" />
            <span aria-hidden="true" className="absolute right-0 bottom-0 h-2 w-2 border-r border-b border-current opacity-40 transition-opacity group-hover:opacity-100" />
          </Link>
        </li>
      ))}
    </ul>
  );
};
