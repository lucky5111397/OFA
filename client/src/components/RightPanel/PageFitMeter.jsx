import React from 'react';
import { Gauge, CheckCircle2, AlertTriangle, AlertOctagon } from 'lucide-react';

export const PageFitMeter = ({ pageFit }) => {
  const {
    status = 'FIT',
    fillPercentage = 60,
    overflowPx = 0,
    overflowLineId = null,
    compactionTier = 'comfortable',
    compactionLimitReached = false
  } = pageFit || {};

  const isOverflow = status === 'OVERFLOW';
  const isNearLimit = status === 'NEAR_LIMIT';

  // Deterministic badge styling & text
  let statusBadge = (
    <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-semibold">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      <span>1 Page • Optimal</span>
    </span>
  );

  let barColor = 'bg-emerald-500';

  if (isOverflow) {
    statusBadge = (
      <span className="inline-flex items-center gap-1 text-rose-700 text-[11px] font-bold">
        <AlertOctagon className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        <span>Content exceeds 1 page</span>
      </span>
    );
    barColor = 'bg-rose-500';
  } else if (isNearLimit) {
    statusBadge = (
      <span className="inline-flex items-center gap-1 text-amber-700 text-[11px] font-semibold">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>1 Page • Near Limit</span>
      </span>
    );
    barColor = 'bg-amber-500';
  }

  return (
    <div className={`flex items-center gap-3 px-3 py-1.5 rounded-lg border text-xs shadow-2xs transition-colors ${
      isOverflow 
        ? 'bg-rose-50/80 border-rose-300' 
        : isNearLimit 
        ? 'bg-amber-50/70 border-amber-300' 
        : 'bg-white border-slate-200'
    }`}>
      {/* Title */}
      <div className="flex items-center gap-1.5">
        <Gauge className={`w-3.5 h-3.5 ${
          isOverflow ? 'text-rose-600' : isNearLimit ? 'text-amber-600' : 'text-blue-600'
        }`} />
        <span className="font-semibold text-slate-700">A4 Page Fit:</span>
      </div>

      {/* Progress Bar & Percentage */}
      <div className="flex items-center gap-2">
        <div className="w-20 bg-slate-200 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-1.5 rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${Math.min(100, fillPercentage)}%` }}
          />
        </div>
        <span className={`font-mono text-[11px] font-semibold ${
          isOverflow ? 'text-rose-700' : isNearLimit ? 'text-amber-700' : 'text-slate-600'
        }`}>
          {fillPercentage}%
        </span>
      </div>

      {/* Status Pill */}
      <div className="border-l border-slate-200 pl-2.5">
        {statusBadge}
      </div>

      {/* Overflow Details when applicable */}
      {isOverflow && (
        <span className="hidden md:inline-block text-[10px] text-rose-600 font-medium">
          {compactionLimitReached ? 'Compaction limit reached' : 'Compacting...'}
          {overflowLineId ? ` (at ${overflowLineId})` : ''}
        </span>
      )}
    </div>
  );
};
