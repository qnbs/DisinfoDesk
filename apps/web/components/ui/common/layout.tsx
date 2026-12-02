import React, { forwardRef } from 'react';
import { Terminal, Wifi, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '../../../store/hooks';
import { setSearchOpen } from '../../../store/slices/uiSlice';
import { useOnline } from '../../layout/hooks';
import { ScrambleText } from '../ScrambleText';
import { cn } from './cn';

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
  /** A state that the page really has, such as unsaved changes. */
  status?: string;
}

/**
 * Three overlapping traces for the oscilloscope behind the header. Each repeats every 400 units, so moving the doubled
 * path by half its width loops without a seam. Drawn once; nothing here is data.
 */
const TRACES = [0, 1, 2].map((layer) => {
  const points: string[] = [];
  for (let x = 0; x <= 800; x += 8) {
    const envelope = 0.55 + 0.45 * Math.sin((2 * Math.PI * x) / 400 + layer);
    points.push(`${x},${(24 + (6 + layer * 2) * Math.sin((2 * Math.PI * x) / 100 + layer * 0.9) * envelope).toFixed(1)}`);
  }
  return `M${points.join(' L')}`;
});

/** The oscilloscope of the original header, as a calm trace that drifts; it stands still with reduced motion. */
const HeaderTrace: React.FC = React.memo(() => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-2/3 overflow-hidden opacity-70 [mask-image:linear-gradient(to_right,transparent,black_40%)]">
    <svg viewBox="0 0 800 48" preserveAspectRatio="none" className="animate-trace h-full w-[200%]">
      {TRACES.map((d, layer) => (
        <path key={d} d={d} fill="none" stroke="rgb(34 211 238)" strokeOpacity={0.18 + layer * 0.14} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  </div>
));
HeaderTrace.displayName = 'HeaderTrace';

/** The connection as it is, in the console's style; the original showed "ONLINE" whatever the state. */
const ConnectionChip: React.FC = () => {
  const { t } = useTranslation();
  const online = useOnline();
  const Icon = online ? Wifi : WifiOff;
  return (
    <span className="flex shrink-0 items-center gap-1.5 rounded border border-slate-800 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] uppercase">
      <Icon size={11} aria-hidden="true" className={online ? 'text-green-400' : 'text-amber-300'} />
      <span className={online ? 'text-green-400' : 'text-amber-300'}>{t(online ? 'common.online' : 'common.offline')}</span>
    </span>
  );
};

/**
 * The header of every page, as a console panel (#302): glass with a lit edge, the oscilloscope, the address of the page
 * decoding itself, the icon in its tile, the title in display capitals and the connection. The title itself never
 * scrambles: screen readers and search read it as it is.
 */
export const PageHeader: React.FC<PageHeaderProps> = React.memo(({ title, subtitle, icon: Icon, actions, children, status }) => {
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const address = `DISINFODESK://${title.toUpperCase().replace(/\s+/g, '_')}`;
  return (
    <header className="relative mb-6 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-slate-950/70 shadow-elevation-2 backdrop-blur-xl">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent-cyan/50 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-noise opacity-[0.03]" />
      <HeaderTrace />
      <div className="relative flex flex-col items-start justify-between gap-4 p-5 md:flex-row md:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <TechIconBox icon={Icon} className="hidden h-12 w-12 sm:flex" />
          <div className="min-w-0">
            <p aria-hidden="true" className="mb-1 flex items-center gap-1 truncate font-mono text-[10px] tracking-[0.2em] text-accent-cyan/80">
              <ScrambleText text={address} step={2} intervalMs={18} />
              <span className="animate-pulse">▍</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 md:gap-3">
              <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-white uppercase drop-shadow-[0_0_18px_rgba(6,182,212,0.25)] md:text-3xl">{title}</h1>
              <ConnectionChip />
            </div>
            {subtitle && <p className="mt-1.5 font-mono text-xs tracking-wide text-slate-300">{subtitle}</p>}
            {status && <p role="status" className="mt-1 text-sm text-amber-300">{status}</p>}
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 md:w-auto md:justify-end">
          <button
            type="button"
            onClick={() => dispatch(setSearchOpen(true))}
            aria-label={t('common.openSearch')}
            className="group flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/80 text-slate-300 outline-none transition-all hover:border-accent-cyan/50 hover:text-accent-cyan hover:shadow-[0_0_14px_rgba(6,182,212,0.25)] focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <Terminal size={18} aria-hidden="true" className="transition-transform group-hover:scale-110" />
          </button>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
      </div>
      {children && <div className="relative border-t border-white/5 px-5 pt-3 pb-5">{children}</div>}
    </header>
  );
});
PageHeader.displayName = 'PageHeader';
