import React from 'react';
import logo from '../../config/logo.json';

/** The icons use the same limit (scripts/brand/logo.mjs): below it, the eye would fill up. */
const SMALL_UP_TO = 32;
const TONE: Readonly<Record<string, string>> = { main: 'text-white', accent: 'text-accent-cyan' };

/** The mark of the app without its ground, in the colors of the theme. The name of the app stands next to it as text. */
export const Logo: React.FC<{ size: number; className?: string }> = ({ size, className }) => (
  <svg width={size} height={size} viewBox={`0 0 ${logo.size} ${logo.size}`} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {(size <= SMALL_UP_TO ? logo.small : logo.full).map(({ d, width, color }) => (
      <path key={d} d={d} strokeWidth={width} stroke="currentColor" className={TONE[color]} />
    ))}
  </svg>
);
