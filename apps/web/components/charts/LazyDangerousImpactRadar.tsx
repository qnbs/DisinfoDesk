import React from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

export type RadarMetricPoint = { subject: string; value: number };

export const LazyDangerousImpactRadar: React.FC<{ data: RadarMetricPoint[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
      <PolarGrid stroke="#334155" strokeDasharray="3 3" />
      <PolarAngleAxis
        dataKey="subject"
        tick={{ fill: '#94a3b8', fontSize: 9, fontFamily: 'monospace' }}
      />
      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
      <Radar
        name="Threat"
        dataKey="value"
        stroke="#ef4444"
        strokeWidth={2}
        fill="#ef4444"
        fillOpacity={0.2}
      />
      <Tooltip
        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#ef4444', fontSize: '10px' }}
        itemStyle={{ color: '#fca5a5' }}
      />
    </RadarChart>
  </ResponsiveContainer>
);

export default LazyDangerousImpactRadar;
