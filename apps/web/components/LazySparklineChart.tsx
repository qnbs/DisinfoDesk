import React from 'react';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';

export type SparklinePoint = { val: number } | { i: number; v: number };

export interface LazySparklineChartProps {
  data: SparklinePoint[];
  dataKey: 'val' | 'v';
  stroke: string;
  gradientId: string;
  gradientColor: string;
}

/** Recharts sparkline — import via React.lazy to keep recharts out of the entry chunk. */
export const LazySparklineChart: React.FC<LazySparklineChartProps> = ({
  data,
  dataKey,
  stroke,
  gradientId,
  gradientColor,
}) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={gradientColor} stopOpacity={0.5} />
          <stop offset="100%" stopColor={gradientColor} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Area
        type="monotone"
        dataKey={dataKey}
        stroke={stroke}
        strokeWidth={2}
        fill={`url(#${gradientId})`}
        isAnimationActive={false}
      />
    </AreaChart>
  </ResponsiveContainer>
);

export default LazySparklineChart;
