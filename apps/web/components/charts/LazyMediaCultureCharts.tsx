import React from 'react';
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';

export type MediaBarPoint = { name: string; value: number };

export const LazyMediaBarChart: React.FC<{ data: MediaBarPoint[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%" debounce={200} minWidth={0}>
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
      <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} />
      <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
      <Tooltip
        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
      />
      <Bar dataKey="value" fill="#8b5cf6" barSize={40} radius={[4, 4, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);
