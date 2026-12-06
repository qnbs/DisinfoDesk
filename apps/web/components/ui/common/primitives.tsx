import React, { forwardRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { useAppSelector } from '../../../store/hooks';
import { playSound, haptic } from '../../../utils/microInteractions';
import { cn } from './cn';

interface CardProps extends React.HTMLAttributes<HTMLElement> { variant?: 'glass' | 'cyber' | 'solid' | 'elevated'; as?: React.ElementType; glow?: boolean; contentClassName?: string; }
export const Card = React.memo(forwardRef<HTMLElement, CardProps>(({ children, className = '', contentClassName = '', onClick, variant = 'glass', glow = false, as: Component = 'div', ...props }, ref) => {
  const soundEnabled = useAppSelector(s => s.settings.config.soundEnabled);
  const variants = {
    glass: "bg-slate-900/50 backdrop-blur-xl border-white/[0.08] hover:border-white/[0.15] hover:shadow-2xl hover:bg-slate-900/60 shadow-[0_4px_24px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.04)]",
    cyber: "bg-slate-950/70 backdrop-blur-lg border-slate-800/80 hover:border-accent-cyan/30 hover:shadow-neon-cyan shadow-lg",
    solid: "bg-slate-950 border-slate-800 hover:border-slate-700 shadow-xl",
    elevated: "bg-slate-900/60 backdrop-blur-2xl border-white/[0.08] shadow-elevation-2 hover:shadow-elevation-3 hover:border-white/[0.15] hover:bg-slate-900/70 shadow-[0_8px_32px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.05)]"
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent<HTMLElement>);
      }
  };

  const handleClick = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (onClick) {
      playSound('click', soundEnabled);
      haptic('light');
      onClick(e);
    }
  }, [onClick, soundEnabled]);

  return (
    <Component 
        ref={ref} 
        className={cn(
            "relative rounded-xl overflow-hidden transition-all duration-300 border group/card", 
            variants[variant], 
            onClick ? "cursor-pointer active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none hover-lift" : "", 
            glow ? "animate-glow-pulse" : "",
            className
        )} 
        onClick={onClick ? handleClick : undefined}
        onKeyDown={handleKeyDown}
        tabIndex={onClick ? 0 : undefined}
        role={onClick ? "button" : undefined}
        {...props}
    >
      <div className="absolute inset-0 bg-noise opacity-[0.03] pointer-events-none mix-blend-overlay" />
      {glow && <div className="absolute -inset-px bg-gradient-to-r from-accent-cyan/20 via-purple-500/10 to-accent-cyan/20 rounded-xl opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 pointer-events-none blur-sm" />}
      <div className={cn("relative z-10 h-full", contentClassName)}>{children}</div>
    </Component>
  );
}));
Card.displayName = 'Card';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'; size?: 'sm' | 'md' | 'lg'; isLoading?: boolean; icon?: React.ReactNode; }
export const Button = React.memo(forwardRef<HTMLButtonElement, ButtonProps>(({ children, variant = 'primary', size = 'md', isLoading = false, icon, className = '', disabled, onClick, ...props }, ref) => {
  const soundEnabled = useAppSelector(s => s.settings.config.soundEnabled);
  const variants = {
    primary: "bg-accent-cyan text-slate-950 hover:bg-cyan-400 border border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)] hover:shadow-[0_0_25px_rgba(6,182,212,0.4)]",
    secondary: "bg-slate-800/80 text-slate-200 border border-slate-700 hover:border-slate-500 hover:bg-slate-700 hover:text-white shadow-sm backdrop-blur-sm",
    ghost: "bg-transparent text-slate-400 hover:text-white hover:bg-white/5 border border-transparent hover:border-white/10",
    danger: "bg-danger-red/10 text-danger-red border border-danger-red/50 hover:bg-danger-red hover:text-white hover:border-danger-red shadow-[0_0_10px_rgba(239,68,68,0.1)]",
    accent: "bg-gradient-to-r from-accent-cyan to-purple-500 text-white border border-white/20 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] hover:brightness-110"
  };
  
  const sizes = { 
      sm: "px-3 py-2 text-[10px] min-h-[44px] gap-1.5", 
      md: "px-4 py-2.5 text-xs min-h-[44px] gap-2", 
      lg: "px-6 py-3 text-sm min-h-[48px] gap-2.5" 
  };

  const handleClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || isLoading) return;
    playSound(variant === 'danger' ? 'error' : 'click', soundEnabled);
    haptic('light');
    onClick?.(e);
  }, [disabled, isLoading, variant, soundEnabled, onClick]);
  
  return (
    <button 
        ref={ref} 
        className={cn(
            "font-bold font-mono uppercase tracking-wider rounded-lg transition-all duration-200 flex items-center justify-center relative overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 focus-visible:ring-accent-cyan disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 touch-manipulation select-none group/btn", 
            variants[variant], 
            variant === 'primary' ? 'appearance-primary-control' : '',
            sizes[size], 
            className
        )} 
        disabled={disabled || isLoading} 
        aria-busy={isLoading}
        onClick={handleClick}
        {...props}
    >
      {/* Subtle inner shine */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none rounded-lg opacity-0 group-hover/btn:opacity-100 transition-opacity" />
      {isLoading && <Loader2 size={size === 'sm' ? 12 : 16} className="animate-spin absolute z-20" />}
      <span className={cn("relative z-10 flex min-w-0 items-center justify-center transition-opacity", isLoading ? 'opacity-0' : 'opacity-100', size === 'sm' ? 'gap-1.5' : 'gap-2')}>
        {icon}
        {children}
      </span>
    </button>
  );
}));
Button.displayName = 'Button';

export const Badge: React.FC<{ label: string; color?: string; className?: string; glow?: boolean }> = React.memo(({ label, className = '', glow = false }) => (
    <span className={cn(
      "px-2.5 py-0.5 rounded-md border text-[9px] font-semibold uppercase tracking-wider backdrop-blur-md font-mono whitespace-nowrap bg-slate-900/80 text-slate-300 border-slate-800 shadow-sm transition-colors duration-200",
      glow ? "border-accent-cyan/30 text-accent-cyan shadow-[0_0_8px_rgba(6,182,212,0.15)]" : "",
      className
    )}>{label}</span>
));
