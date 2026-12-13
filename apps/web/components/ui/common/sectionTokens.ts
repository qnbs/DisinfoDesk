export type SectionAccent = 'cyan' | 'purple' | 'amber' | 'neutral';

/**
 * Shared Dual-Reference surface tokens (#221): combines Vault-inspired refined slate layering
 * with Globe/Console-inspired hairline luminous edge, adapting across Dark and Light appearances.
 */
export const SECTION_SURFACE_CLASS =
  'relative overflow-hidden rounded-xl border border-slate-800/90 bg-slate-950/65 shadow-elevation-1 backdrop-blur-md';

export const SECTION_HAIRLINE_CLASSES: Readonly<Record<SectionAccent, string>> = {
  cyan: 'from-transparent via-accent-cyan/45 to-transparent',
  purple: 'from-transparent via-accent-purple/45 to-transparent',
  amber: 'from-transparent via-amber-400/45 to-transparent',
  neutral: 'from-transparent via-slate-600/45 to-transparent',
};
