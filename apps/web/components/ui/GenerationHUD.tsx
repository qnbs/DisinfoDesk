import React, { useEffect, useState } from 'react';
import { Cpu, Image as ImageIcon, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type HUDMode = 'ANALYSIS' | 'IMAGE' | 'CREATIVE' | 'STREAM';

interface GenerationHUDProps {
  mode: HUDMode;
  isVisible: boolean;
  className?: string;
  variant?: 'card' | 'overlay';
}

const APPEARANCE: Record<HUDMode, { icon: typeof Cpu; text: string; border: string }> = {
  ANALYSIS: { icon: Cpu, text: 'text-accent-cyan', border: 'border-accent-cyan/30' },
  STREAM: { icon: Cpu, text: 'text-accent-cyan', border: 'border-accent-cyan/30' },
  IMAGE: { icon: ImageIcon, text: 'text-purple-400', border: 'border-purple-500/30' },
  CREATIVE: { icon: Zap, text: 'text-yellow-400', border: 'border-yellow-500/30' },
};

/**
 * Waiting indicator. It shows only what is known: that a request is running, and for how
 * long. Providers report neither progress nor confidence, so none is displayed.
 */
const ActiveHUD: React.FC<Omit<GenerationHUDProps, 'isVisible'>> = ({ mode, className = '', variant = 'card' }) => {
  const { t } = useTranslation();
  const [seconds, setSeconds] = useState(0);
  const { icon: Icon, text, border } = APPEARANCE[mode];

  useEffect(() => {
    // Monotonic: unaffected by changes of the system clock.
    const started = performance.now();
    const timer = setInterval(() => setSeconds(Math.floor((performance.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const frame = variant === 'overlay'
    ? 'absolute inset-0 z-50 bg-slate-950/60 backdrop-blur-xl'
    : `relative rounded-xl bg-slate-950/70 backdrop-blur-xl border p-8 ${border}`;

  return (
    <div className={`${frame} flex flex-col items-center justify-center gap-4 text-center ${className}`} role="status">
      <Icon size={40} className={`${text} animate-pulse`} aria-hidden="true" />
      <div className="text-sm font-bold text-white">{t(`common.aiWaiting.${mode}`)}</div>
      {/* Not announced every second. */}
      <div className="text-xs font-mono text-slate-400" aria-hidden="true">{t('common.aiWaiting.elapsed', { seconds })}</div>
    </div>
  );
};

export const GenerationHUD: React.FC<GenerationHUDProps> = ({ isVisible, ...rest }) =>
  isVisible ? <ActiveHUD {...rest} /> : null;
