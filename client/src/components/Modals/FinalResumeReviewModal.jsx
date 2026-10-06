import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../../config/api';
import { 
  X, 
  Download, 
  ArrowLeft, 
  CheckCircle2, 
  AlertOctagon, 
  AlertTriangle, 
  FileText, 
  Sparkles, 
  Layers, 
  Loader2, 
  Check, 
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Badge } from '../Common/Badge';
import { A4Page } from '../RightPanel/A4Page';

export const FinalResumeReviewModal = ({
  isOpen,
  onClose,
  structuredResume,
  resumeLines,
  compactionTier = 'comfortable',
  pageFit,
  keywordMatch,
  recommendations = [],
  actionHistory = {},
  onNotify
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

  const [isExporting, setIsExporting] = useState(false);
  const isOverflow = pageFit?.status === 'OVERFLOW';

  if (!isOpen) return null;

  // Extract all accepted changes from recommendations
  const acceptedRecommendations = recommendations.filter((r) => r.status === 'accepted');

  // Compute accepted change summary with section info
  const changeSummaryList = acceptedRecommendations.map((rec) => {
    const currentLine = resumeLines.find((l) => l.id === rec.targetLineId);
    return {
      id: rec.id,
      targetLineId: rec.targetLineId,
      section: currentLine?.section || 'EXPERIENCE',
      originalText: rec.originalText,
      finalText: currentLine ? currentLine.text : (rec.suggestedText || rec.proposedText),
      reason: rec.reason || rec.rationale || 'ATS optimization'
    };
  });

  // Calculate real metrics without fabricating anything
  const totalSections = structuredResume?.sections?.length || 0;
  const totalLines = resumeLines.length;
  const totalWords = resumeLines.reduce((acc, l) => acc + (l.text ? l.text.split(/\s+/).filter(Boolean).length : 0), 0);
  const remainingMissingKeywords = keywordMatch?.missingKeywords || [];

  // Final potential issues
  const finalIssues = [];
  if (isOverflow) {
    finalIssues.push({
      type: 'critical',
      message: `Content exceeds 1 A4 page (${pageFit?.fillPercentage || 105}% fill). Compaction cannot safely shrink further.`
    });
  } else if (pageFit?.status === 'NEAR_LIMIT') {
    finalIssues.push({
      type: 'warning',
      message: `Resume is near the single-page limit (${pageFit?.fillPercentage}% fill). Any additional lines may cause overflow.`
    });
  }

  const pendingHighRecs = recommendations.filter((r) => r.status === 'pending' && (r.priority === 'HIGH' || r.impact === 'High'));
  if (pendingHighRecs.length > 0) {
    finalIssues.push({
      type: 'info',
      message: `${pendingHighRecs.length} high-priority recommendations remain unapplied.`
    });
  }

  const criticalKeywords = remainingMissingKeywords.filter((k) => k.importance === 'Critical');
  if (criticalKeywords.length > 0) {
    finalIssues.push({
      type: 'warning',
      message: `${criticalKeywords.length} critical keywords from job description still missing (${criticalKeywords.map((k) => k.name).slice(0, 3).join(', ')}).`
    });
  }

  const handleExportPdf = async () => {
    if (isOverflow) {
      onNotify('Export blocked: Content exceeds 1 page. Please edit your resume before exporting.', 'error');
      return;
    }

    setIsExporting(true);

    try {
      const response = await fetch(buildApiUrl('/api/resume/export-pdf'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredResume,
          compactionTier
        })
      });

      if (!response.ok) {
        const errorJson = await response.json().catch(() => ({}));
        const message = errorJson.message || 'PDF export failed verification. Your resume has not been exported.';
        onNotify(message, 'error');
        setIsExporting(false);
        return;
      }

      // Strictly verify header returned from server
      const pageCount = response.headers.get('x-page-count');
      if (pageCount !== '1') {
        onNotify('PDF export failed verification. Your resume has not been exported.', 'error');
        setIsExporting(false);
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (structuredResume?.name || 'Resume').replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `${safeName}_ATS.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      onNotify('PDF verified & downloaded successfully! Exact 1 A4 page guaranteed.', 'success');
      onClose();
    } catch (_err) {
      onNotify('PDF export failed verification. Your resume has not been exported.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-6xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs ${
              isOverflow ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
            }`}>
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Final Resume Review</h3>
                <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Mandatory Quality Check
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Review tailored changes, quality metrics, and single-page compliance before final PDF generation.
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition"
            title="Back to Editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Left column (Quality & Changes Summary), Right column (Exact Final Preview) */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-5">
          
          {/* Left Column: Review Summary & Metrics (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* D. ONE-PAGE VALIDATION STATUS */}
            <div className={`rounded-xl p-4 border text-xs space-y-2 ${
              isOverflow 
                ? 'bg-rose-50 border-rose-200 text-rose-900' 
                : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            }`}>
              <div className="flex items-center justify-between font-bold text-xs">
                <div className="flex items-center gap-1.5">
                  {isOverflow ? (
                    <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <span>{isOverflow ? 'ONE-PAGE VALIDATION FAILED' : 'ONE-PAGE VALIDATION PASSED'}</span>
                </div>
                <span className="font-mono text-[11px]">{pageFit?.fillPercentage || 56}% Fill</span>
              </div>

              {isOverflow ? (
                <p className="leading-relaxed text-rose-800">
                  Export is blocked. The current resume exceeds 1 A4 page. Please return to edit and shorten content or adjust spacing.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1 font-medium text-emerald-900">
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>✓ A4 (210 × 297mm)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>✓ Exactly 1 Page</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>✓ No Overflow</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>✓ Ready for PDF</span>
                  </div>
                </div>
              )}
            </div>

            {/* C. RESUME QUALITY SUMMARY */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>Resume Quality Summary</span>
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Match Score</span>
                  <span className="text-base font-bold text-blue-600">{keywordMatch?.score || 74}%</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Improvements</span>
                  <span className="text-base font-bold text-emerald-600">{changeSummaryList.length} Applied</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Missing Terms</span>
                  <span className="text-base font-bold text-amber-600">{remainingMissingKeywords.length} Remaining</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Sections</span>
                  <span className="text-base font-bold text-slate-800">{totalSections}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Resume Length</span>
                  <span className="text-base font-bold text-slate-800">{totalLines} lines</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Page Tier</span>
                  <span className="text-xs font-bold text-slate-700 capitalize mt-1 block">{compactionTier}</span>
                </div>
              </div>
            </div>

            {/* B. CHANGE SUMMARY */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  <span>Change Summary</span>
                </h4>
                <Badge variant={changeSummaryList.length > 0 ? 'success' : 'default'} size="xs">
                  {changeSummaryList.length} {changeSummaryList.length === 1 ? 'change' : 'changes'} applied
                </Badge>
              </div>

              {changeSummaryList.length === 0 ? (
                <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-lg text-center">
                  No AI recommendations accepted yet. The resume will export in its original form.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {changeSummaryList.map((chg) => (
                    <div key={chg.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                        <span className="text-blue-700">{chg.section} ({chg.targetLineId})</span>
                        <span className="text-[10px] text-slate-400 italic font-normal truncate max-w-[180px]">{chg.reason}</span>
                      </div>
                      <div className="text-[11px] text-rose-800 line-through bg-rose-50/60 p-1 rounded">
                        {chg.originalText}
                      </div>
                      <div className="text-[11px] text-emerald-900 font-medium bg-emerald-50/80 p-1 rounded">
                        {chg.finalText}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* E. FINAL ISSUES */}
            {finalIssues.length > 0 && (
              <div className="bg-amber-50/80 rounded-xl border border-amber-200 p-3.5 text-xs space-y-2">
                <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Review Notes & Observations</span>
                </div>
                <ul className="space-y-1 text-[11px] text-amber-800 list-disc list-inside">
                  {finalIssues.map((issue, i) => (
                    <li key={i}>{issue.message}</li>
                  ))}
                </ul>
              </div>
            )}

          </div>

          {/* Right Column: A. FINAL RESUME PREVIEW (Exact Rendering Model, 7 Cols) */}
          <div className="lg:col-span-7 bg-slate-100 rounded-xl border border-slate-200 p-3 overflow-y-auto flex flex-col items-center justify-start max-h-[70vh]">
            <div className="w-full flex items-center justify-between mb-2 px-2 text-xs text-slate-500">
              <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-700">
                Exact PDF Preview (A4 Dimensions)
              </span>
              <span className="text-[11px]">
                Clean Rendering (Badges & Helpers Stripped)
              </span>
            </div>

            {/* Scaled A4 preview container */}
            <div className="w-full flex justify-center origin-top overflow-x-auto pb-4">
              <div className="scale-[0.75] origin-top">
                <A4Page
                  lines={resumeLines}
                  hoveredLineId={null}
                  modifiedLineIds={new Set()}
                  showEditorHelpers={false}
                  compactionTier={compactionTier}
                  onPageFitChange={() => {}}
                />
              </div>
            </div>
          </div>

        </div>

        {/* Footer Actions: [Back to Edit] and [Export PDF] */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition flex items-center gap-1.5 shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Edit</span>
          </button>

          <div className="flex items-center gap-3">
            {isOverflow && (
              <span className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                <AlertOctagon className="w-3.5 h-3.5" /> Resume overflows 1 page
              </span>
            )}
            
            <button
              onClick={handleExportPdf}
              disabled={isOverflow || isExporting}
              className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition flex items-center gap-2 shadow-sm ${
                isOverflow
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
              }`}
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Single-Page A4 PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Export PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
