import React, { forwardRef } from 'react';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppDispatch } from '../../../store/hooks';
import { setSearchOpen } from '../../../store/slices/uiSlice';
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

export const PageHeader: React.FC<PageHeaderProps> = React.memo(({ title, subtitle, icon: Icon, actions, children, status }) => {
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  return (
    <header className="mb-6 shrink-0 border-b border-slate-800 pb-5">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <Icon size={28} className="hidden shrink-0 text-accent-cyan sm:block" aria-hidden="true" />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
            {status && <p role="status" className="mt-1 text-sm text-amber-300">{status}</p>}
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center justify-between gap-2 md:w-auto md:justify-end">
          <button
            type="button"
            onClick={() => dispatch(setSearchOpen(true))}
            aria-label={t('common.openSearch')}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700 text-slate-300 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <Search size={18} aria-hidden="true" />
          </button>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
      </div>
      {children && <div className="mt-4">{children}</div>}
    </header>
  );
});
PageHeader.displayName = 'PageHeader';
