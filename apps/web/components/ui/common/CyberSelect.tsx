import React, { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

export interface CyberSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  /** Optional leading icon rendered inside the left inset of the control. */
  icon?: React.ReactNode;
  /** Compact toolbar size (`sm`) or standard form field size (`md`). */
  size?: 'sm' | 'md';
  /** Visual highlight when a non-default filter value is active. */
  active?: boolean;
  /** Optional extra classes on the outer relative wrapper. */
  wrapperClassName?: string;
}

const SIZE_CLASSES: Readonly<Record<'sm' | 'md', string>> = {
  sm: 'py-2 text-xs font-mono tracking-wide',
  md: 'py-2.5 text-base md:text-sm',
};

/**
 * Branded, accessible select control powered by native `<select>` + progressive
 * `appearance: base-select` / `::picker(select)` styling with Dark/Light parity
 * and a calm reduced-motion fallback.
 */
export const CyberSelect = React.memo(
  forwardRef<HTMLSelectElement, CyberSelectProps>(
    ({ icon, size = 'md', active = false, className = '', wrapperClassName = '', children, ...props }, ref) => (
      <span className={cn('cyber-select-wrap', wrapperClassName)}>
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-3 z-10 flex items-center justify-center transition-colors',
              active ? 'text-accent-cyan' : 'text-slate-400',
            )}
          >
            {icon}
          </span>
        )}
        <select
          ref={ref}
          data-active={active ? 'true' : undefined}
          className={cn(
            'cyber-select pr-9',
            icon ? 'pl-9' : 'pl-3',
            SIZE_CLASSES[size],
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={cn(
            'cyber-select-chevron pointer-events-none absolute right-3 z-10 transition-colors',
            active ? 'text-accent-cyan' : 'text-slate-400',
          )}
        />
      </span>
    ),
  ),
);
CyberSelect.displayName = 'CyberSelect';
