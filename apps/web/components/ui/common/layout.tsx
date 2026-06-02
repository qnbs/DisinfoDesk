import React, { forwardRef } from 'react';
import { Terminal } from 'lucide-react';
import { useAppDispatch } from '../../../store/hooks';
import { setSearchOpen } from '../../../store/slices/uiSlice';
import { cn } from './cn';
import { HeaderVisualizer } from './HeaderVisualizer';

// --- UI Components ---

interface PageFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  as?: React.ElementType;
}

export const PageFrame = React.memo(forwardRef<HTMLDivElement, PageFrameProps>(({ children, className = '', as: Component = 'div', ...props }, ref) => (
    <Component ref={ref} className={cn("relative min-h-full w-full", className)} {...props}>
      <div className="relative z-10 p-4 md:p-6 lg:p-8 max-w-[1920px] mx-auto pb-safe-bottom md:pb-24 animate-fade-in-up">
        {children}
      </div>
    </Component>
)));
PageFrame.displayName = 'PageFrame';

export const TechIconBox: React.FC<{ icon: React.ElementType, className?: string, color?: string }> = React.memo(({ icon: Icon, className = "w-12 h-12", color = "text-accent-cyan" }) => (
  <div className={cn("relative rounded-lg flex items-center justify-center bg-slate-950 border border-slate-800 shadow-inner group overflow-hidden shrink-0", className)}>
    <div className="absolute inset-0 opacity-20 bg-accent-cyan/10 group-hover:opacity-40 transition-opacity" />
    <Icon size={className.includes('12') ? 20 : 24} className={cn("relative z-10 transition-transform duration-300 group-hover:scale-110", color)} />
  </div>
));

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  status?: string;
  statusColor?: string;
  visualizerState?: 'IDLE' | 'BUSY' | 'ALERT' | 'LISTENING';
}

export const PageHeader: React.FC<PageHeaderProps> = React.memo(({ title, subtitle, icon: Icon, actions, children, status = "ONLINE", statusColor = "bg-green-500", visualizerState = "IDLE" }) => {
  const dispatch = useAppDispatch();
  return (
    <header className="relative bg-slate-950/80 border border-white/[0.08] rounded-xl mb-6 shadow-elevation-2 overflow-hidden group shrink-0 select-none backdrop-blur-2xl transition-all duration-500 hover:border-white/[0.15] hover:shadow-elevation-3">
      {/* Visualizer Background */}
      <div className="absolute inset-0 z-0 h-full w-full" aria-hidden="true">
          <HeaderVisualizer state={visualizerState} />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-noise opacity-[0.03]" />
          {/* Subtle top glow line */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-accent-cyan/30 to-transparent" />
      </div>

      <div className="relative z-10 p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4 min-w-0 w-full md:w-auto">
              <TechIconBox icon={Icon} className="w-12 h-12 hidden sm:flex" />
              <div className="flex flex-col min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-2 md:gap-3">
                      <h1 className="text-xl md:text-2xl font-bold font-display text-white tracking-tight leading-none uppercase truncate max-w-full">{title}</h1>
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 shrink-0">
                        <span className={cn("w-1.5 h-1.5 rounded-full animate-pulse shadow-[0_0_8px_currentColor]", statusColor.replace('bg-', 'text-').replace('text-', 'bg-'))} />
                        <span className={cn("text-[9px] font-mono font-bold tracking-[0.1em] uppercase opacity-90", statusColor.replace('bg-', 'text-'))}>{status}</span>
                      </div>
                  </div>
                  {subtitle && <span className="text-[11px] font-mono uppercase tracking-widest text-slate-500 mt-1 truncate block">{subtitle}</span>}
              </div>
          </div>
          
          {/* Actions - Flex Wrap for Mobile */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto mt-2 md:mt-0 justify-between md:justify-end">
             <button 
                onClick={() => dispatch(setSearchOpen(true))} 
                aria-label="Open command terminal"
                className="group relative flex items-center justify-center w-10 h-10 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-accent-cyan/50 rounded-lg transition-all hover:shadow-neon-cyan active:scale-95 focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none"
             >
                <Terminal size={18} className="text-slate-400 group-hover:text-accent-cyan transition-colors" />
             </button>
             <div className="flex flex-wrap gap-2">
                {actions}
             </div>
          </div>
      </div>
      {children && <div className="pb-5 pt-1 relative z-10 animate-fade-in px-5 md:pl-[80px] md:pr-5 border-t border-white/5 mt-2">{children}</div>}
    </header>
  );
});