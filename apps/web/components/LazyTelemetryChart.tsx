import React from 'react';
import { AreaChart, Area, ResponsiveContainer, CartesianGrid } from 'recharts';

const COLOR_INFECTED = 'var(--color-danger-red, #ef4444)';
const COLOR_INCUBATING = 'var(--color-accent-amber, #f59e0b)';
const COLOR_RECOVERED = 'var(--color-success-green, #10b981)';
const COLOR_GRID = 'var(--color-slate-800, #1e293b)';

export const LazyTelemetryChart: React.FC<{ telemetry: Record<string, number>[] }> = ({ telemetry }) => (
  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <AreaChart data={telemetry}>
      <defs>
        <linearGradient id="gradInf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor={COLOR_INFECTED} stopOpacity={0.35} />
          <stop offset="95%" stopColor={COLOR_INFECTED} stopOpacity={0} />
        </linearGradient>
        <linearGradient id="gradRec" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor={COLOR_RECOVERED} stopOpacity={0.22} />
          <stop offset="95%" stopColor={COLOR_RECOVERED} stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid strokeDasharray="3 3" stroke={COLOR_GRID} vertical={false} />
      <Area type="monotone" dataKey="infected" stroke={COLOR_INFECTED} strokeWidth={2} fill="url(#gradInf)" isAnimationActive={false} />
      <Area type="monotone" dataKey="incubating" stroke={COLOR_INCUBATING} strokeWidth={1.5} fill="transparent" isAnimationActive={false} />
      <Area type="monotone" dataKey="recovered" stroke={COLOR_RECOVERED} strokeWidth={1.5} fill="url(#gradRec)" isAnimationActive={false} />
    </AreaChart>
  </ResponsiveContainer>
);

export default LazyTelemetryChart;
