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
  ReferenceLine,
} from 'recharts';

export type ThreatScatterPoint = {
  id: string;
  title: string;
  popularity: number;
  severity: number;
  z: number;
};

export const LazyDangerousThreatScatter: React.FC<{
  data: ThreatScatterPoint[];
  scatterXLabel: string;
  scatterYLabel: string;
  onHoverId: (id: string | null) => void;
}> = ({ data, scatterXLabel, scatterYLabel, onHoverId }) => (
  <ResponsiveContainer width="100%" height="100%" debounce={200} minWidth={0}>
    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
      <XAxis
        type="number"
        dataKey="popularity"
        name={scatterXLabel}
        unit="%"
        stroke="#64748b"
        tick={{ fontSize: 9, fontFamily: 'monospace', fill: '#64748b' }}
        tickLine={false}
        axisLine={{ stroke: '#334155' }}
      />
      <YAxis
        type="number"
        dataKey="severity"
        name={scatterYLabel}
        domain={[0, 5]}
        stroke="#64748b"
        tick={{ fontSize: 9, fontFamily: 'monospace', fill: '#64748b' }}
        tickLine={false}
        axisLine={{ stroke: '#334155' }}
        tickFormatter={(val) => ['-', 'LOW', 'MED', 'HIGH', 'EXT'][val] || ''}
      />
      <ZAxis type="number" dataKey="z" range={[60, 500]} />
      <Tooltip
        cursor={{ strokeDasharray: '3 3', stroke: '#ef4444' }}
        content={({ active, payload }) => {
          if (active && payload?.length && payload[0]?.payload) {
            const d = payload[0].payload as ThreatScatterPoint;
            return (
              <div className="bg-slate-950 border border-red-500/50 p-3 rounded shadow-xl backdrop-blur-md z-50">
                <div className="text-white font-bold text-xs mb-1 uppercase tracking-wide">
                  {d.title}
                </div>
                <div className="w-full h-px bg-red-900/50 my-1" />
                <div className="text-[10px] text-slate-400 font-mono">
                  <span className="text-accent-cyan">{scatterXLabel.toUpperCase()}:</span>{' '}
                  {d.popularity}%
                  <br />
                  <span className="text-red-500">{scatterYLabel.toUpperCase()}:</span>{' '}
                  {d.severity}/4
                </div>
              </div>
            );
          }
          return null;
        }}
      />
      <ReferenceLine y={2.5} stroke="#ef4444" strokeDasharray="3 3" opacity={0.5} />
      <Scatter
        name="Threats"
        data={data}
        shape="circle"
        onMouseEnter={(point) => onHoverId(point.payload.id)}
        onMouseLeave={() => onHoverId(null)}
      >
        {data.map((entry, index) => (
          <Cell
            key={`cell-${index}`}
            fill={entry.severity >= 3 ? '#ef4444' : '#f59e0b'}
            fillOpacity={0.6}
            stroke={entry.severity >= 3 ? '#ef4444' : '#f59e0b'}
            className="hover:opacity-100 transition-opacity cursor-crosshair"
          />
        ))}
      </Scatter>
    </ScatterChart>
  </ResponsiveContainer>
);

export default LazyDangerousThreatScatter;
