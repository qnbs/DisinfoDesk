import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

export type SystemMetricPoint = { time: string | number; cpu: number; mem: number };

export const LazySettingsTelemetryChart: React.FC<{ data: SystemMetricPoint[] }> = ({
  data,
}) => (
  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <AreaChart data={data}>
      <defs>
        <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
          <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
      <XAxis dataKey="time" hide />
      <YAxis hide domain={[0, 100]} />
      <Tooltip
        contentStyle={{
          backgroundColor: '#0f172a',
          border: '1px solid #334155',
          fontSize: '10px',
        }}
      />
      <Area
        type="monotone"
        dataKey="cpu"
        stroke="#3b82f6"
        strokeWidth={2}
        fill="url(#cpuGrad)"
        isAnimationActive={false}
      />
      <Area
        type="monotone"
        dataKey="mem"
        stroke="#a855f7"
        strokeWidth={2}
        fill="url(#memGrad)"
        isAnimationActive={false}
      />
    </AreaChart>
  </ResponsiveContainer>
);

export default LazySettingsTelemetryChart;
