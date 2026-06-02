import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export type HelpMetricPoint = { time: string | number; ping: number; load: number };

export const LazyHelpTelemetryChart: React.FC<{ data: HelpMetricPoint[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <AreaChart data={data}>
      <defs>
        <linearGradient id="gradPing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
        </linearGradient>
      </defs>
      <XAxis dataKey="time" hide />
      <YAxis hide domain={[0, 60]} />
      <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155' }} />
      <Area
        type="monotone"
        dataKey="ping"
        stroke="#06b6d4"
        strokeWidth={2}
        fill="url(#gradPing)"
        isAnimationActive={false}
      />
      <Area
        type="monotone"
        dataKey="load"
        stroke="#8b5cf6"
        strokeWidth={1}
        fill="transparent"
        isAnimationActive={false}
      />
    </AreaChart>
  </ResponsiveContainer>
);

export default LazyHelpTelemetryChart;
