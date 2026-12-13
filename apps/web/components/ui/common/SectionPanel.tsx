import React, { useId } from 'react';
import { cn } from './cn';
import {
  SECTION_HAIRLINE_CLASSES,
  SECTION_SURFACE_CLASS,
  type SectionAccent,
} from './sectionTokens';

const ICON_TONE_CLASSES: Readonly<Record<SectionAccent, string>> = {
  cyan: 'border-accent-cyan/30 bg-accent-cyan/10 text-accent-cyan',
  purple: 'border-accent-purple/30 bg-accent-purple/10 text-accent-purple',
  amber: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  neutral: 'border-slate-700 bg-slate-900/80 text-slate-300',
};

export interface SectionPanelProps {
  readonly title: string;
  readonly eyebrow?: string;
  readonly subtitle?: string;
  readonly icon?: React.ElementType;
  readonly accent?: SectionAccent;
  readonly badge?: React.ReactNode;
  readonly headerAction?: React.ReactNode;
  readonly headingId?: string;
  readonly className?: string;
  readonly contentClassName?: string;
  readonly children: React.ReactNode;
}

/**
 * Cohesive route-agnostic section container (#221) synthesizing Globe atmospheric precision
 * and Vault functional panel hierarchy without enforcing a single route layout.
 */
export const SectionPanel: React.FC<SectionPanelProps> = React.memo(({
  title,
  eyebrow,
  subtitle,
  icon: Icon,
  accent = 'cyan',
  badge,
  headerAction,
  headingId,
  className = '',
  contentClassName = '',
  children,
}) => {
  const generatedId = useId();
  const resolvedId = headingId ?? generatedId;

  return (
    <section
      aria-labelledby={resolvedId}
      className={cn(SECTION_SURFACE_CLASS, className)}
    >
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r',
          SECTION_HAIRLINE_CLASSES[accent],
        )}
      />
      <div className="relative p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <span
                aria-hidden="true"
                className={cn(
                  'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                  ICON_TONE_CLASSES[accent],
                )}
              >
                <Icon size={17} />
              </span>
            )}
            <div className="min-w-0">
              {eyebrow && (
                <p className="mb-0.5 font-mono text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                  {eyebrow}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={resolvedId} className="font-display text-lg font-semibold tracking-tight text-white">
                  {title}
                </h2>
                {badge}
              </div>
              {subtitle && (
                <p className="mt-1 max-w-prose text-xs leading-relaxed text-slate-300">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
        <div className={contentClassName}>{children}</div>
      </div>
    </section>
  );
});
SectionPanel.displayName = 'SectionPanel';
