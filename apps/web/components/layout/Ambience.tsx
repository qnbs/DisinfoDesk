import React from 'react';

/**
 * The atmosphere behind every page (#302): a fine grid, a vignette and three slowly breathing lights. Decoration only;
 * it sits behind the content of the layout, catches no pointer and stops breathing with reduced motion (styles.css).
 * Only opacity animates, so the browser can keep the blurred lights on their own layers.
 */
export const Ambience: React.FC = React.memo(() => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    <div className="absolute inset-0 bg-grid" />
    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-mystic-dark/50 to-mystic-dark" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,var(--dd-color-canvas)_70%)]" />
    <div className="absolute -top-[10%] -left-[10%] h-[40%] w-[40%] animate-pulse-slow rounded-full bg-accent-cyan/[0.06] blur-[120px]" />
    <div className="absolute top-[30%] -right-[5%] h-[30%] w-[30%] animate-pulse-slow rounded-full bg-accent-purple/[0.06] blur-[120px] [animation-delay:3s]" />
    <div className="absolute bottom-[10%] left-[20%] h-[25%] w-[25%] animate-pulse-slow rounded-full bg-blue-500/[0.04] blur-[100px] [animation-delay:6s]" />
    <div className="absolute inset-0 bg-noise opacity-[0.03]" />
  </div>
));
Ambience.displayName = 'Ambience';
