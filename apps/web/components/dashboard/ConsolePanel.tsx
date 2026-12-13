import React, { useId } from 'react';
import type { LucideIcon } from 'lucide-react';
import { SECTION_HAIRLINE_CLASSES, cn } from '../ui/Common';
import { useReducedMotion } from '../ui/useReducedMotion';

interface ConsolePanelProps {
  title: string;
  Icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
  /** Entrance delay in milliseconds, so that the panels arrive one after the other. */
  delay?: number;
  /** Colour of the icon in the header. */
  accent?: string;
  /** Something at the right of the header, such as a count. */
  aside?: React.ReactNode;
}

/** A panel of the console: glass, corner marks, a monospaced header. It rises into place; reduced motion skips that. */
export const ConsolePanel: React.FC<ConsolePanelProps> = ({ title, Icon, children, className, delay = 0, accent = 'text-accent-cyan', aside }) => {
  const id = useId();
  const reducedMotion = useReducedMotion();
  return (
    <section
      aria-labelledby={id}
      style={reducedMotion ? undefined : { animationDelay: `${delay}ms` }}
      className={cn(
        'relative overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900/60 p-5 shadow-elevation-2 backdrop-blur-sm md:p-6',
        reducedMotion
          ? 'opacity-100'
          : 'animate-fade-in-up opacity-0 motion-reduce:animate-none motion-reduce:opacity-100',
        className,
      )}
    >
      <div aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r', SECTION_HAIRLINE_CLASSES.cyan)} />
      <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-3 w-3 rounded-tl-xl border-t border-l border-accent-cyan/50" />
      <span aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 rounded-br-xl border-r border-b border-accent-cyan/50" />
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={id} className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.2em] text-slate-300 uppercase">
          <Icon size={14} aria-hidden="true" className={accent} />
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
};
