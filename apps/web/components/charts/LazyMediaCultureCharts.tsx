import React from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';

export type MediaScatterPoint = {
  x: number;
  y: number;
  z: number;
  title: string;
  type: string;
};

export type MediaBarPoint = { name: string; value: number };

export const LazyMediaScatterChart: React.FC<{
  data: MediaScatterPoint[];
  axisYearLabel: string;
  axisRealityLabel: string;
  seriesLabel: string;
}> = ({ data, axisYearLabel, axisRealityLabel, seriesLabel }) => (
  <ResponsiveContainer width="100%" height="100%" debounce={200} minWidth={0}>
    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
      <XAxis
        type="number"
        dataKey="x"
        name={axisYearLabel}
        domain={['auto', 'auto']}
        stroke="#64748b"
        tick={{ fontSize: 10 }}
      />
      <YAxis
        type="number"
        dataKey="y"
        name={axisRealityLabel}
        unit="%"
        stroke="#64748b"
        tick={{ fontSize: 10 }}
      />
      <ZAxis type="number" dataKey="z" range={[50, 400]} />
      <Tooltip
        cursor={{ strokeDasharray: '3 3' }}
        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '12px' }}
      />
      <Scatter name={seriesLabel} data={data} fill="#8884d8">
        {data.map((entry, index) => (
          <Cell
            key={`cell-${index}`}
            fill={
              entry.type === 'MOVIE'
                ? '#06b6d4'
                : entry.type === 'BOOK'
                  ? '#8b5cf6'
                  : '#ef4444'
            }
          />
        ))}
      </Scatter>
    </ScatterChart>
  </ResponsiveContainer>
);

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
