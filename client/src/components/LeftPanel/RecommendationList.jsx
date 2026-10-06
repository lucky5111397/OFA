import React from 'react';
import { RecommendationCard } from './RecommendationCard';
import { Sparkles, CheckCheck } from 'lucide-react';

export const RecommendationList = ({
  recommendations,
  resumeLines,
  onAccept,
  onReject,
  onEdit,
  onUndo,
  onAcceptAllHigh,
  onRejectAllLow,
  hoveredLineId,
  onHoverLine
}) => {
  if (recommendations.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <CheckCheck className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
        <h4 className="text-sm font-semibold text-slate-800">No recommendations in this view</h4>
        <p className="text-xs text-slate-500 mt-1">
          Switch filters or import a new resume/job description to generate fresh ATS recommendations.
        </p>
      </div>
    );
  }

  // Map lines by ID for quick lookup
  const lineMap = new Map(resumeLines.map(l => [l.id, l]));

  return (
    <div className="space-y-3.5">
      {(onAcceptAllHigh || onRejectAllLow) && recommendations.length > 0 && (
        <div className="flex gap-2 justify-end mb-2">
          {onAcceptAllHigh && (
            <button
              onClick={onAcceptAllHigh}
              className="text-xs font-semibold px-2.5 py-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded transition"
            >
              Accept all High
            </button>
          )}
          {onRejectAllLow && (
            <button
              onClick={onRejectAllLow}
              className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded transition"
            >
              Reject all Low
            </button>
          )}
        </div>
      )}
      {recommendations.map((rec) => {
        const targetLine = lineMap.get(rec.targetLineId);
        const isHighlighted = hoveredLineId === rec.targetLineId;

        return (
          <RecommendationCard
            key={rec.id}
            recommendation={rec}
            targetLine={targetLine}
            onAccept={onAccept}
            onReject={onReject}
            onEdit={onEdit}
            onUndo={onUndo}
            isHighlighted={isHighlighted}
            onHoverLine={onHoverLine}
          />
        );
      })}
    </div>
  );
};

