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

export type AuthorRadarPoint = { subject: string; value: number };

export const LazyAuthorInfluenceRadar: React.FC<{ data: AuthorRadarPoint[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <RadarChart data={data}>
      <PolarGrid stroke="#334155" />
      <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
      <Radar dataKey="value" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.25} strokeWidth={2} />
      <Tooltip
        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', fontSize: '11px' }}
        itemStyle={{ color: '#e2e8f0' }}
      />
    </RadarChart>
  </ResponsiveContainer>
);

export default LazyAuthorInfluenceRadar;
