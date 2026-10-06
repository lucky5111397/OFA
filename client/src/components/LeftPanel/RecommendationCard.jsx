import React, { useState } from 'react';
import { 
  Check, 
  X, 
  Edit3, 
  RotateCcw, 
  ArrowRight, 
  Sparkles, 
  CornerDownRight, 
  AlertCircle,
  Save
} from 'lucide-react';
import { Badge } from '../Common/Badge';

export const RecommendationCard = ({
  recommendation,
  targetLine,
  onAccept,
  onReject,
  onEdit,
  onUndo,
  isHighlighted,
  onHoverLine
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(recommendation.proposedText);
  const [honestyConfirmed, setHonestyConfirmed] = useState(false);

  const handleSaveEdit = () => {
    onEdit(recommendation.id, editedText);
    setIsEditing(false);
  };

  const isAccepted = recommendation.status?.toLowerCase() === 'accepted';
  const isRejected = recommendation.status?.toLowerCase() === 'rejected';
  const isPending = recommendation.status?.toLowerCase() === 'pending';

  const impactVariants = {
    High: 'danger',
    Medium: 'warning',
    Low: 'default'
  };

  return (
    <div 
      data-testid="recommendation-card"
      data-target-line={recommendation.targetLineId}
      className={`rounded-xl border bg-white p-4 transition-all duration-200 shadow-xs ${
        isHighlighted ? 'ring-2 ring-blue-500 border-blue-400' : 'border-slate-200 hover:border-slate-300'
      } ${isAccepted ? 'border-emerald-200 bg-emerald-50/20' : ''} ${isRejected ? 'opacity-60 bg-slate-50' : ''}`}
      onMouseEnter={() => onHoverLine(recommendation.targetLineId)}
      onMouseLeave={() => onHoverLine(null)}
    >
      {/* Header with target line & tags */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant="primary" size="xs">
            Target: {recommendation.targetLineId}
          </Badge>
          <Badge variant={impactVariants[recommendation.impact] || 'default'} size="xs">
            {recommendation.impact} Impact
          </Badge>
          <span className="text-[11px] text-slate-500 font-medium">
            {recommendation.category}
          </span>
        </div>

        {/* Status tag */}
        {isAccepted && (
          <Badge variant="success" size="xs" className="gap-1">
            <Check className="w-2.5 h-2.5" /> Tailored
          </Badge>
        )}
        {isRejected && (
          <Badge variant="default" size="xs" className="gap-1 text-slate-400">
            <X className="w-2.5 h-2.5" /> Dismissed
          </Badge>
        )}
      </div>

      {/* Rationale */}
      <p className="text-xs text-slate-700 leading-relaxed mb-3">
        {recommendation.rationale}
      </p>

      {/* Diff View */}
      <div className="space-y-2 mb-3 text-xs">
        {/* Original Line */}
        <div className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-100 text-rose-950 font-sans">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 mb-1 flex items-center gap-1">
            <span>Original Line</span>
          </div>
          <div className="text-rose-900 line-through opacity-80 leading-relaxed text-[11px]">
            {recommendation.originalText}
          </div>
        </div>

        {/* Proposed Line / Edit Form */}
        <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-100 text-emerald-950 font-sans">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              <span>ATS-Optimized Replacement</span>
            </span>
            {isPending && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="text-[10px] text-emerald-700 hover:text-emerald-900 flex items-center gap-1 hover:underline"
              >
                <Edit3 className="w-2.5 h-2.5" /> Edit text
              </button>
            )}
          </div>

          {isEditing ? (
            <div className="mt-1 space-y-2">
              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                rows={3}
                className="w-full text-xs p-2 rounded border border-emerald-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white text-slate-800"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-2 py-0.5 rounded text-[11px] text-slate-600 hover:bg-emerald-100/50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-2 py-0.5 rounded text-[11px] bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1"
                >
                  <Save className="w-3 h-3" /> Save Changes
                </button>
              </div>
            </div>
          ) : (
            <div className="text-emerald-900 font-medium leading-relaxed text-[11px]">
              {recommendation.proposedText}
            </div>
          )}
        </div>
      </div>

      {/* Target Preview Context */}
      {targetLine && (
        <div className="text-[10px] text-slate-400 mb-3 flex items-center gap-1">
          <CornerDownRight className="w-3 h-3 text-slate-400 shrink-0" />
          <span>Active in Resume:</span>
          <span className="text-slate-600 truncate max-w-[280px]">
            {targetLine.text}
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
        {isPending && (
          <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
            <span className="flex items-center gap-1 text-emerald-600 font-medium bg-emerald-50 px-1.5 py-0.5 rounded">
              <Check className="w-3 h-3" /> Layout-safe
            </span>
            <span>
              {(() => {
                const charDiff = (recommendation.proposedText || '').length - (recommendation.originalText || '').length;
                const lines = Math.round(charDiff / 90); // approximate chars per line
                return lines > 0 ? `+${lines} line${lines === 1 ? '' : 's'}` : `${lines} line${lines === -1 ? '' : 's'}`;
              })()}
            </span>
          </div>
        )}

        {isPending && recommendation.requiresHonestyConfirmation && !isEditing && (
          <div className="flex items-start gap-2 bg-amber-50 text-amber-900 p-2 rounded border border-amber-200 text-[11px] mb-1">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold mb-1">Confirm you actually have this.</p>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={honestyConfirmed} 
                  onChange={(e) => setHonestyConfirmed(e.target.checked)}
                  className="rounded border-amber-300 text-amber-600 focus:ring-amber-500" 
                />
                <span>I confirm this experience/skill is accurate.</span>
              </label>
            </div>
          </div>
        )}

        {isPending ? (
          <div className="flex items-center gap-2 w-full">
            <button
              onClick={() => onAccept(recommendation.id)}
              disabled={recommendation.requiresHonestyConfirmation && !honestyConfirmed}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition shadow-2xs ${
                recommendation.requiresHonestyConfirmation && !honestyConfirmed 
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Accept Change</span>
            </button>
            <button
              onClick={() => onReject(recommendation.id)}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium transition"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-slate-500 italic">
              {isAccepted ? 'Applied to resume line' : 'Suggestion dismissed'}
            </span>
            <button
              onClick={() => onUndo(recommendation.id)}
              className="inline-flex items-center gap-1 py-1 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition shadow-2xs"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Undo</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

