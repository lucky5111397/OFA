import React, { useEffect } from 'react';
import { AlertOctagon, X, RotateCcw, Edit3, Check } from 'lucide-react';

export const OverflowWarningModal = ({
  isOpen,
  onClose,
  overflowData,
  onKeepChange,
  onUndoChange,
  onEditChange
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

  if (!isOpen || !overflowData) return null;

  const { recId, targetLineId, lineText, previousText } = overflowData;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-rose-200 shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-rose-100 bg-rose-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shadow-xs">
              <AlertOctagon className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Page Overflow Warning
              </h3>
              <p className="text-xs text-rose-800">
                Applying this change makes the resume exceed one page.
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

        {/* Content Body */}
        <div className="p-5 space-y-3.5 text-xs">
          <p className="text-slate-700 leading-relaxed">
            The applied change increased line length, pushing total resume height past the single-page boundary. OFA strictly guarantees that exported resumes are exactly 1 A4 page.
          </p>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-800">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
              Modified Line ({targetLineId}):
            </span>
            <span className="font-medium text-slate-900 leading-relaxed block">
              {lineText}
            </span>
          </div>

          <p className="text-[11px] text-slate-500">
            Choose how you would like to proceed:
          </p>
        </div>

        {/* Actions: Keep Change, Undo, Edit */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-2">
          <button
            onClick={() => onUndoChange(recId)}
            className="w-full sm:w-auto px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <button
              onClick={() => onEditChange(recId)}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-lg border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Text</span>
            </button>

            <button
              onClick={onKeepChange}
              className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Keep Change</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
