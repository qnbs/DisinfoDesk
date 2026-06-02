import React, { Suspense, type ReactNode } from 'react';

export const ChartSuspense: React.FC<{ children: ReactNode; minHeight?: number }> = ({
  children,
  minHeight = 120,
}) => (
  <Suspense
    fallback={
      <div
        className="w-full bg-slate-800/20 animate-pulse rounded"
        style={{ minHeight }}
        aria-hidden
      />
    }
  >
    {children}
  </Suspense>
);
