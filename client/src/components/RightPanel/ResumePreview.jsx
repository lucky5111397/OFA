import React, { useState, useEffect, useRef } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  Eye, 
  Printer,
  Sliders,
  AlertTriangle,
  AlertOctagon,
  Maximize
} from 'lucide-react';
import { A4Page } from './A4Page';
import { PageFitMeter } from './PageFitMeter';
import { COMPACTION_PRESETS } from '../../utils/pageFitEngine';

export const ResumePreview = ({
  lines,
  originalLines,
  compareMode = 'updated',
  onCompareModeChange,
  hoveredLineId,
  aiModifiedLineIds = new Set(),
  manualModifiedLineIds = new Set(),
  onResetOriginal,
  pageFit,
  onPageFitChange,
  compactionTier = 'comfortable',
  onCompactionTierChange
}) => {
  const [scale, setScale] = useState(0.9); // Default comfortable preview scale
  const [showEditorHelpers, setShowEditorHelpers] = useState(true);
  const containerRef = useRef(null);

  const modifiedCount = aiModifiedLineIds.size + manualModifiedLineIds.size;
  const isOverflow = pageFit?.status === 'OVERFLOW';

  const A4_WIDTH_PX = 794; // ~210mm in pixels at 96dpi

  const fitToContainer = () => {
    if (!containerRef.current) return;
    const containerWidth = containerRef.current.clientWidth;
    const padding = 32; // 16px padding on each side (p-4)
    const availableWidth = containerWidth - padding;
    
    // Scale to fit available width, max 1.0
    const newScale = Math.min(1.0, availableWidth / A4_WIDTH_PX);
    
    // If we're on a very small screen (mobile), scale might be around 0.4 - 0.5
    // Ensure we don't go smaller than necessary, but guarantee no horizontal scroll
    setScale(Math.max(0.3, newScale));
  };

  useEffect(() => {
    // Initial fit
    fitToContainer();
    
    // Auto-fit on window resize
    const handleResize = () => {
      fitToContainer();
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleZoom = (delta) => {
    setScale((prev) => Math.min(1.4, Math.max(0.3, Math.round((prev + delta) * 10) / 10)));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col h-full bg-slate-100 rounded-xl border border-slate-200 overflow-hidden shadow-xs">
      
      {/* Top Preview Controls Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Live Page Fit Meter */}
          <PageFitMeter pageFit={pageFit} />
          
          {/* Modified Lines Badge */}
          {modifiedCount > 0 && (
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {modifiedCount} {modifiedCount === 1 ? 'line' : 'lines'} tailored
            </span>
          )}
        </div>

        {/* View, Compaction & Zoom Controls */}
        <div className="flex items-center gap-1.5 text-xs flex-wrap">
          
          {/* Compare Mode Selector */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
            <select
              value={compareMode}
              onChange={(e) => onCompareModeChange && onCompareModeChange(e.target.value)}
              className="text-[11px] font-medium bg-transparent text-slate-700 focus:outline-none cursor-pointer"
              title="Compare original and updated versions"
            >
              <option value="updated">Updated</option>
              <option value="original">Original</option>
              <option value="changes">Changes Only</option>
            </select>
          </div>

          {/* Compaction Tier Selector */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5">
            <Sliders className="w-3 h-3 text-slate-500" />
            <select
              value={compactionTier}
              onChange={(e) => onCompactionTierChange && onCompactionTierChange(e.target.value)}
              className="text-[11px] font-medium bg-transparent text-slate-700 focus:outline-none cursor-pointer"
              title="Controlled safe compaction presets (Never goes below professional 9pt minimum)"
            >
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
              <option value="dense">Dense (Min Limit)</option>
            </select>
          </div>

          {/* Helper toggle */}
          <button
            onClick={() => setShowEditorHelpers(!showEditorHelpers)}
            className={`px-2 py-1 rounded border text-xs font-medium transition flex items-center gap-1 ${
              showEditorHelpers
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            title="Toggle line IDs and change highlights"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{showEditorHelpers ? 'Editor' : 'Clean'}</span>
          </button>

          {/* Zoom Out */}
          <button
            onClick={() => handleZoom(-0.1)}
            disabled={scale <= 0.3}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 transition"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <span className="font-mono text-[11px] text-slate-600 px-1 select-none min-w-[36px] text-center hidden sm:inline-block">
            {Math.round(scale * 100)}%
          </span>

          {/* Zoom In */}
          <button
            onClick={() => handleZoom(0.1)}
            disabled={scale >= 1.4}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 transition"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {/* Fit */}
          <button
            onClick={fitToContainer}
            className="px-2 py-1 flex items-center gap-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium transition"
            title="Auto-fit to screen"
          >
            <Maximize className="w-3.5 h-3.5 sm:hidden" />
            <span className="hidden sm:inline">Fit</span>
          </button>

          {/* Print/Browser Print */}
          <button
            onClick={handlePrint}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition hidden md:block"
            title="Browser Print Preview"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Overflow Warning Banner when Content Exceeds 1 Page */}
      {isOverflow && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2 flex items-center justify-between text-xs text-rose-800 animate-fade-in">
          <div className="flex items-center gap-2 font-medium">
            <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              Resume exceeds 1 page ({pageFit.fillPercentage}%). Compaction limit reached. Export blocked until content is edited or shortened.
            </span>
          </div>
          {pageFit.overflowLineId && (
            <span className="font-mono text-[11px] bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded border border-rose-300 shrink-0 hidden sm:inline-block">
              Starts at: {pageFit.overflowLineId}
            </span>
          )}
        </div>
      )}

      {/* Scalable Paper Canvas Container */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8 flex justify-center items-start bg-slate-200/60 print:bg-white print:p-0"
      >
        {compareMode === 'changes' ? (
          <div className="w-full max-w-3xl bg-white shadow-sm border border-slate-200 rounded p-6">
            <h3 className="font-semibold text-lg mb-4 text-slate-800 border-b pb-2">Changes Only</h3>
            {modifiedCount === 0 ? (
              <div className="text-slate-500 italic text-sm py-4 text-center">No changes have been applied yet.</div>
            ) : (
              <div className="space-y-4">
                {lines.filter(l => aiModifiedLineIds.has(l.id) || manualModifiedLineIds.has(l.id)).map(updatedLine => {
                  const originalLine = originalLines?.find(l => l.id === updatedLine.id) || { text: '' };
                  return (
                    <div key={updatedLine.id} className="text-sm font-sans border rounded overflow-hidden">
                      <div className="bg-slate-50 border-b px-3 py-1.5 flex justify-between items-center text-xs text-slate-500 font-mono">
                        <span>{updatedLine.id} {aiModifiedLineIds.has(updatedLine.id) ? '(AI Tailored)' : '(Manual Edit)'}</span>
                        <span>{updatedLine.kind}</span>
                      </div>
                      <div className="p-3 bg-rose-50/50 text-rose-900 border-b border-rose-100 relative">
                        <span className="absolute left-2 text-rose-400 font-bold">-</span>
                        <span className="pl-4 block opacity-80 line-through">{originalLine.text}</span>
                      </div>
                      <div className="p-3 bg-emerald-50/50 text-emerald-900 relative">
                        <span className="absolute left-2 text-emerald-500 font-bold">+</span>
                        <span className="pl-4 block font-medium">{updatedLine.text}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div 
            className="transition-transform duration-200 origin-top shadow-xl print:shadow-none"
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'top center'
            }}
          >
            <A4Page
              lines={compareMode === 'original' ? originalLines : lines}
              hoveredLineId={hoveredLineId}
              aiModifiedLineIds={compareMode === 'original' ? new Set() : aiModifiedLineIds}
              manualModifiedLineIds={compareMode === 'original' ? new Set() : manualModifiedLineIds}
              showEditorHelpers={compareMode !== 'original' && showEditorHelpers}
              compactionTier={compactionTier}
              onPageFitChange={compareMode !== 'original' ? onPageFitChange : undefined}
            />
          </div>
        )}
      </div>

    </div>
  );
};
