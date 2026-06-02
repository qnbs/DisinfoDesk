import React, { useRef, useState } from 'react';
import { AlertOctagon, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

export const HoldButton: React.FC<{
  onComplete: () => void;
  label: string;
  icon?: React.ReactNode;
  color?: string;
  sub?: string;
}> = ({ onComplete, label, icon, color = 'bg-red-600', sub }) => {
  const { t } = useLanguage();
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<number | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  const start = () => {
    if (isComplete) return;
    intervalRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setIsComplete(true);
          onComplete();
          return 100;
        }
        return prev + 2;
      });
    }, 20);
  };

  const stop = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (!isComplete) setProgress(0);
  };

  return (
    <button
      onMouseDown={start}
      onMouseUp={stop}
      onMouseLeave={stop}
      onTouchStart={start}
      onTouchEnd={stop}
      className="relative w-full overflow-hidden rounded-xl border border-red-900/50 bg-red-950/10 py-4 px-6 text-left transition-all hover:bg-red-900/20 active:scale-[0.99] select-none group"
    >
      <div
        className={`absolute top-0 left-0 h-full ${color} transition-all duration-75 opacity-20`}
        style={{ width: `${progress}%` }}
      />
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <div className="text-red-500 font-bold uppercase tracking-widest text-xs flex items-center gap-2">
            {isComplete ? (
              <CheckCircle2 size={14} />
            ) : (
              icon || <AlertOctagon size={14} />
            )}
            {isComplete
              ? t.settings.labels.protocolExecuted
              : progress > 0
                ? `${t.settings.labels.confirming} ${progress}%`
                : label}
          </div>
          {sub && (
            <div className="text-[10px] text-red-400/60 mt-1 font-mono">{sub}</div>
          )}
        </div>
        <div className="h-1.5 w-24 bg-red-900/30 rounded-full overflow-hidden">
          <div className={`h-full ${color}`} style={{ width: `${progress}%` }} />
        </div>
      </div>
    </button>
  );
};

export const ControlToggle: React.FC<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (c: boolean) => void;
  icon: React.ReactNode;
}> = React.memo(({ label, description, checked, onChange, icon }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`
      w-full flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer group select-none relative overflow-hidden text-left
      ${checked ? 'bg-slate-900 border-accent-cyan/50 shadow-[0_0_15px_rgba(6,182,212,0.1)]' : 'bg-slate-950/30 border-slate-800 hover:border-slate-600 hover:bg-slate-900/50'}
    `}
  >
    <div className="flex items-center gap-4 relative z-10">
      <div
        className={`p-2.5 rounded-lg transition-all duration-300 ${checked ? 'text-accent-cyan bg-accent-cyan/10 scale-110' : 'text-slate-500 bg-slate-900'}`}
      >
        {icon}
      </div>
      <div>
        <div
          className={`font-bold text-xs uppercase tracking-wide transition-colors ${checked ? 'text-white' : 'text-slate-400'}`}
        >
          {label}
        </div>
        {description && (
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">{description}</div>
        )}
      </div>
    </div>
    <div
      className={`w-10 h-5 rounded-full p-0.5 transition-all duration-300 border ${checked ? 'bg-accent-cyan/20 border-accent-cyan' : 'bg-slate-900 border-slate-700'}`}
    >
      <div
        className={`w-3.5 h-3.5 rounded-full bg-current shadow-sm transition-all duration-300 ${checked ? 'translate-x-5 text-accent-cyan shadow-[0_0_8px_cyan]' : 'translate-x-0 text-slate-500'}`}
      />
    </div>
    {checked && <div className="absolute inset-0 bg-accent-cyan/5 pointer-events-none" />}
  </button>
));

export const RangeSlider: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  format?: (v: number) => string;
  color?: string;
}> = ({ label, value, min, max, step, onChange, format, color = 'bg-accent-cyan' }) => (
  <div className="p-5 bg-slate-900/40 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
    <div className="flex justify-between mb-3">
      <span className="font-bold text-xs text-slate-400 uppercase tracking-wider">
        {label}
      </span>
      <span className="font-mono text-accent-cyan text-xs font-bold">
        {format ? format(value) : value}
      </span>
    </div>
    <div className="relative h-2 bg-slate-950 rounded-full border border-slate-800 overflow-hidden">
      <div
        className={`absolute top-0 left-0 h-full ${color} opacity-80 pointer-events-none transition-all duration-300`}
        style={{ width: `${((value - min) / (max - min)) * 100}%` }}
      />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  </div>
);
