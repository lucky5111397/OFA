import React, { useEffect } from 'react';
import { AlertTriangle, X, RefreshCw, Check, ArrowRight } from 'lucide-react';

export const StaleRecommendationModal = ({
  isOpen,
  onClose,
  staleData,
  onForceApply,
  onRecalculate
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !staleData) return null;

  const { recommendation, currentText } = staleData;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-amber-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shadow-xs">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Stale Recommendation Warning
              </h3>
              <p className="text-xs text-amber-800">
                This suggestion is based on an older version of this line.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comparison Body */}
        <div className="p-5 space-y-3.5 text-xs">
          <p className="text-slate-600 leading-relaxed">
            You manually edited this line after AI recommendations were generated. Blindly applying this recommendation will overwrite your recent manual edit.
          </p>

          <div className="space-y-2">
            {/* Original Analyzed Text */}
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-0.5">
                Baseline Analyzed by AI:
              </span>
              <span className="text-slate-700 leading-relaxed">
                {recommendation.originalText}
              </span>
            </div>

            {/* Current Active Text in Resume */}
            <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-200">
              <span className="text-[10px] font-semibold text-blue-700 uppercase block mb-0.5">
                Your Current Manual Version:
              </span>
              <span className="text-blue-950 font-medium leading-relaxed">
                {currentText}
              </span>
            </div>

            {/* AI Proposed Replacement */}
            <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200">
              <span className="text-[10px] font-semibold text-emerald-700 uppercase block mb-0.5">
                AI Suggested Replacement:
              </span>
              <span className="text-emerald-950 font-medium leading-relaxed">
                {recommendation.suggestedText || recommendation.proposedText}
              </span>
            </div>
          </div>
        </div>

        {/* Actions: Review / Apply, Recalculate, Cancel */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-2">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition"
          >
            Cancel
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <button
              onClick={() => onRecalculate(recommendation)}
              className="flex-1 sm:flex-none px-3 py-2 rounded-lg border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recalculate</span>
            </button>

            <button
              onClick={() => onForceApply(recommendation)}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Review & Apply</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
