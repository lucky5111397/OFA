import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Header } from './components/Header';
import { MatchScoreCard } from './components/LeftPanel/MatchScoreCard';
import { MissingKeywords } from './components/LeftPanel/MissingKeywords';
import { FilterBar } from './components/LeftPanel/FilterBar';
import { RecommendationList } from './components/LeftPanel/RecommendationList';
import { ResumePreview } from './components/RightPanel/ResumePreview';
import { InputDrawer } from './components/Modals/InputDrawer';
import { StructureInspectorModal } from './components/Modals/StructureInspectorModal';
import { FinalResumeReviewModal } from './components/Modals/FinalResumeReviewModal';
import { StaleRecommendationModal } from './components/Modals/StaleRecommendationModal';
import { Toast } from './components/Common/Toast';
import { 
  INITIAL_STRUCTURED_RESUME, 
  INITIAL_RECOMMENDATIONS, 
  INITIAL_JOB_DESCRIPTION,
  INITIAL_KEYWORD_MATCH
} from './sampleData/initialResumeData';
import { useResumeHistory } from './hooks/useResumeHistory';
import { flattenSections } from './utils/resumeModelOperations';
import { buildApiUrl } from './config/api';

import { useSessionPersistence } from './hooks/useSessionPersistence';

export function App() {
  // Single Source of Truth: Authoritative Structured Resume Model with Undo/Redo
  const resumeHistory = useResumeHistory(INITIAL_STRUCTURED_RESUME);

  // Recommendations and Job Description State
  const [recommendations, setRecommendations] = useState(INITIAL_RECOMMENDATIONS);
  const [jobDescription, setJobDescription] = useState(INITIAL_JOB_DESCRIPTION);
  const [keywordMatch, setKeywordMatch] = useState(INITIAL_KEYWORD_MATCH);
  
  // Track Recommendation Status History
  const [actionHistory, setActionHistory] = useState({});
  const [recommendationModifiedLineIds, setRecommendationModifiedLineIds] = useState(new Set());
  
  // Interactive UI State
  const [hoveredLineId, setHoveredLineId] = useState(null);
  const [currentFilter, setCurrentFilter] = useState('all'); 
  const [currentImpactFilter, setCurrentImpactFilter] = useState('all');
  const [compareMode, setCompareMode] = useState('updated');
  const [activeMobileTab, setActiveMobileTab] = useState('recommendations');
  const [backendConnected, setBackendConnected] = useState(false);
  
  // Modals
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [isStructureOpen, setIsStructureOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  
  // Page-Fit Engine
  const [pageFit, setPageFit] = useState({
    status: 'FIT', fillPercentage: 56, overflowPx: 0, overflowLineId: null, compactionTier: 'comfortable', compactionLimitReached: false
  });
  const [compactionTier, setCompactionTier] = useState('comfortable');
  
  // Notification Toast
  const [toast, setToast] = useState(null);

  // Session Persistence Hook
  const { isRestored, clearSession } = useSessionPersistence({
    resumeHistory,
    recommendations,
    jobDescription,
    keywordMatch,
    actionHistory,
    recommendationModifiedLineIds,
    compactionTier,
    setRecommendations,
    setJobDescription,
    setKeywordMatch,
    setActionHistory,
    setRecommendationModifiedLineIds,
    setCompactionTier
  });

  const notify = (message, type = 'info') => {
    setToast({ message, type });
  };

  // Check Backend Connection on Mount
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch(buildApiUrl('/api/health'));
        if (response.ok) {
          const data = await response.json();
          if (data.status === 'ok') {
            setBackendConnected(true);
          }
        }
      } catch (_err) {
        // Safe silent check - no technical error leaked to user
        setBackendConnected(false);
      }
    };

    checkBackend();
  }, []);

  // Derive flat lines for preview and recommendations from the authoritative structured resume
  const resumeLines = useMemo(() => {
    return flattenSections(resumeHistory.structuredResume?.sections || []);
  }, [resumeHistory.structuredResume]);

  // Combined modified lines set (recommendation accepted edits + manual structure edits)
  const allModifiedLineIds = useMemo(() => {
    const combined = new Set(recommendationModifiedLineIds);
    if (resumeHistory.manuallyEditedLineIds) {
      resumeHistory.manuallyEditedLineIds.forEach((id) => combined.add(id));
    }
    return combined;
  }, [recommendationModifiedLineIds, resumeHistory.manuallyEditedLineIds]);

  // Stale Recommendation Protection State
  const [staleData, setStaleData] = useState(null);

  // Accept Recommendation:
  // ONLY changes the target line. The rest of the resume remains completely untouched!
  const handleAcceptRecommendation = (recId) => {
    const rec = recommendations.find((r) => r.id === recId);
    if (!rec) return;

    const targetLine = resumeLines.find((l) => l.id === rec.targetLineId);
    if (!targetLine) {
      notify('Target line not found in resume.', 'error');
      return;
    }

    // Phase 4: Stale recommendation protection
    if (rec.originalText && targetLine.text !== rec.originalText) {
      setStaleData({
        recommendation: rec,
        currentText: targetLine.text
      });
      return; // Do not apply immediately, show warning modal
    }

    applyRecommendation(rec, targetLine);
  };

  const applyRecommendation = (rec, targetLine) => {
    // Save previous state to history for Undo
    setActionHistory((prev) => ({
      ...prev,
      [rec.id]: {
        targetLineId: rec.targetLineId,
        previousLineText: targetLine.text,
        previousStatus: rec.status
      }
    }));

    // Update line in authoritative structured model
    resumeHistory.onEditText(rec.targetLineId, rec.suggestedText || rec.proposedText);

    // Update recommendation status
    setRecommendations((prev) =>
      prev.map((r) => (r.id === rec.id ? { ...r, status: 'accepted' } : r))
    );

    // Mark line as modified
    setRecommendationModifiedLineIds((prev) => {
      const next = new Set(prev);
      next.add(rec.targetLineId);
      return next;
    });

    notify(`Line ${rec.targetLineId} updated with ATS-tailored content.`, 'success');

    // Live Auto-Scroll to the changed line
    setTimeout(() => {
      const el = document.getElementById(rec.targetLineId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('animate-pulse');
        setTimeout(() => el.classList.remove('animate-pulse'), 1500);
      }
    }, 100);
  };

  const handleAcceptAllHigh = () => {
    let appliedCount = 0;
    recommendations.forEach((rec) => {
      if (rec.status !== 'pending' || rec.impact?.toLowerCase() !== 'high') return;
      const targetLine = resumeLines.find((l) => l.id === rec.targetLineId);
      if (targetLine && targetLine.text === rec.originalText && !rec.requiresHonestyConfirmation) {
        applyRecommendation(rec, targetLine);
        appliedCount++;
      }
    });
    if (appliedCount > 0) notify(`Applied ${appliedCount} High impact recommendations.`, 'success');
  };

  const handleRejectAllLow = () => {
    let rejectedCount = 0;
    setRecommendations((prev) =>
      prev.map((r) => {
        if (r.status === 'pending' && r.impact?.toLowerCase() === 'low') {
          rejectedCount++;
          return { ...r, status: 'rejected' };
        }
        return r;
      })
    );
    if (rejectedCount > 0) notify(`Dismissed ${rejectedCount} Low impact recommendations.`, 'info');
  };

  // Reject Recommendation:
  // Dismisses the recommendation without altering resume text
  const handleRejectRecommendation = (recId) => {
    const rec = recommendations.find((r) => r.id === recId);
    if (!rec) return;

    setActionHistory((prev) => ({
      ...prev,
      [recId]: {
        targetLineId: rec.targetLineId,
        previousLineText: null,
        previousStatus: rec.status
      }
    }));

    setRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status: 'rejected' } : r))
    );

    notify('Recommendation dismissed.', 'info');
  };

  // Edit Recommendation Proposed Text
  const handleEditRecommendation = (recId, newProposedText) => {
    setRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, proposedText: newProposedText } : r))
    );
    notify('Custom text saved to recommendation.', 'success');
  };

  // Undo Recommendation (Reverts Accepted or Rejected change)
  const handleUndoRecommendation = (recId) => {
    const historyEntry = actionHistory[recId];
    if (!historyEntry) return;

    // If it was accepted and modified a line, restore previous line text
    if (historyEntry.previousLineText !== null) {
      resumeHistory.onEditText(historyEntry.targetLineId, historyEntry.previousLineText);

      setRecommendationModifiedLineIds((prev) => {
        const next = new Set(prev);
        next.delete(historyEntry.targetLineId);
        return next;
      });
    }

    // Revert recommendation status
    setRecommendations((prev) =>
      prev.map((r) => (r.id === recId ? { ...r, status: historyEntry.previousStatus || 'pending' } : r))
    );

    // Clean up history entry
    setActionHistory((prev) => {
      const next = { ...prev };
      delete next[recId];
      return next;
    });

    notify('Action undone. Resume line restored.', 'info');
  };

  // Handle Newly Parsed Resume from Drawer
  const handleParsedResume = (parsedData) => {
    if (!parsedData || !Array.isArray(parsedData.sections)) {
      notify('Received invalid parsed resume data.', 'error');
      return;
    }

    // Set new model as single source of truth
    resumeHistory.setModel(parsedData, true);
    setRecommendationModifiedLineIds(new Set());
    setActionHistory({});

    // Open Structure Check modal so user reviews and confirms lines
    setIsStructureOpen(true);
  };

  // Reset to initial sample data
  const handleResetOriginal = () => {
    resumeHistory.setModel(INITIAL_STRUCTURED_RESUME, true);
    setRecommendations(INITIAL_RECOMMENDATIONS);
    setActionHistory({});
    setRecommendationModifiedLineIds(new Set());
    setJobDescription(INITIAL_JOB_DESCRIPTION);
    setKeywordMatch(INITIAL_KEYWORD_MATCH);
    clearSession();
    notify('Reset to default sample resume.', 'info');
  };

  // Filter recommendations
  const counts = {
    all: recommendations.length,
    pending: recommendations.filter((r) => r.status?.toLowerCase() === 'pending').length,
    accepted: recommendations.filter((r) => r.status?.toLowerCase() === 'accepted').length,
    rejected: recommendations.filter((r) => r.status?.toLowerCase() === 'rejected').length
  };

  const impactCounts = {
    all: recommendations.length,
    high: recommendations.filter((r) => r.impact?.toLowerCase() === 'high').length,
    medium: recommendations.filter((r) => r.impact?.toLowerCase() === 'medium').length,
    low: recommendations.filter((r) => r.impact?.toLowerCase() === 'low').length
  };

  const filteredRecommendations = recommendations.filter((r) => {
    const statusMatch = currentFilter === 'all' || r.status?.toLowerCase() === currentFilter;
    const impactMatch = currentImpactFilter === 'all' || r.impact?.toLowerCase() === currentImpactFilter;
    return statusMatch && impactMatch;
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const abortControllerRef = useRef(null);

  const handleAnalyze = async () => {
    if (!jobDescription || !jobDescription.trim()) {
      notify('Please add a Job Description first.', 'error');
      return;
    }
    if (!resumeHistory.structuredResume?.sections?.length) {
      notify('Please add a Resume first.', 'error');
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setIsAnalyzing(true);
    notify('Analyzing resume against job description...', 'info');

    try {
      const response = await fetch(buildApiUrl('/api/analysis/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredResume: resumeHistory.structuredResume,
          jobDescription
        }),
        signal: abortController.signal
      });

      if (!response.ok) {
        if (response.status === 429 || response.status === 503) {
           throw new Error('Service is currently experiencing high load. Please try again later.');
        }
        let errMsg = 'Analysis failed.';
        try {
          const errData = await response.json();
          if (errData && errData.message) errMsg = errData.message;
        } catch (_) {}
        throw new Error(errMsg);
      }

      const data = await response.json();
      
      if (data.success && data.data) {
        setRecommendations(data.data.recommendations || []);
        if (data.data.missingKeywords || data.data.matchScore) {
          setKeywordMatch({
            score: data.data.matchScore || 0,
            verdict: data.data.verdict || 'Needs Work',
            verdictDescription: data.data.verdictDescription || '',
            matchedKeywords: data.data.matchedKeywords || [],
            missingKeywords: data.data.missingKeywords || []
          });
        }
        setActionHistory({});
        setRecommendationModifiedLineIds(new Set());
        notify(`Analysis complete. ${data.data.recommendations?.length || 0} recommendations generated.`, 'success');
      } else {
        throw new Error(data.message || 'Invalid response from server.');
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Analysis aborted');
      } else {
        console.error(err);
        notify('Error analyzing resume: ' + err.message, 'error');
      }
    } finally {
      if (abortControllerRef.current === abortController) {
        setIsAnalyzing(false);
        abortControllerRef.current = null;
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-800">
      {/* Top Navigation Header */}
      <Header
        backendConnected={backendConnected}
        onOpenInput={() => setIsInputOpen(true)}
        onOpenStructure={() => setIsStructureOpen(true)}
        onOpenExport={() => setIsExportOpen(true)}
        onAnalyze={handleAnalyze}
        isAnalyzing={isAnalyzing}
        activeMobileTab={activeMobileTab}
        setActiveMobileTab={setActiveMobileTab}
        pendingCount={counts.pending}
        acceptedCount={counts.accepted}
      />

      {/* Main Two-Panel Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 lg:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          {/* LEFT PANEL: Recommendations & ATS Analysis (Desktop: 5 cols, Mobile: toggleable) */}
          <section 
            aria-label="ATS Recommendations Panel"
            className={`lg:col-span-5 space-y-4 ${
              activeMobileTab === 'recommendations' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Match Score Card */}
            <MatchScoreCard
              scoreData={keywordMatch}
              acceptedCount={counts.accepted}
              totalCount={recommendations.length}
            />

            {/* Missing Keywords Extraction */}
            <MissingKeywords missingKeywords={keywordMatch.missingKeywords} />

            {/* Filter Bar */}
            <FilterBar
              currentFilter={currentFilter}
              onFilterChange={setCurrentFilter}
              currentImpactFilter={currentImpactFilter}
              onImpactFilterChange={setCurrentImpactFilter}
              counts={counts}
              impactCounts={impactCounts}
            />

            {/* Recommendations List */}
            <RecommendationList
              recommendations={filteredRecommendations}
              resumeLines={resumeLines}
              onAccept={handleAcceptRecommendation}
              onReject={handleRejectRecommendation}
              onEdit={handleEditRecommendation}
              onUndo={handleUndoRecommendation}
              onAcceptAllHigh={handleAcceptAllHigh}
              onRejectAllLow={handleRejectAllLow}
              hoveredLineId={hoveredLineId}
              onHoverLine={setHoveredLineId}
            />
          </section>

          {/* RIGHT PANEL: Live A4 Resume Preview (Desktop: 7 cols, Mobile: toggleable) */}
          <section 
            aria-label="Live Resume Preview Panel"
            className={`lg:col-span-7 h-[calc(100vh-6rem)] sticky top-20 ${
              activeMobileTab === 'preview' ? 'block' : 'hidden lg:block'
            }`}
          >
            <ResumePreview
              lines={resumeLines}
              originalLines={flattenSections(resumeHistory.originalResume?.sections || [])}
              compareMode={compareMode}
              onCompareModeChange={setCompareMode}
              hoveredLineId={hoveredLineId}
              aiModifiedLineIds={recommendationModifiedLineIds}
              manualModifiedLineIds={resumeHistory.manuallyEditedLineIds || new Set()}
              onResetOriginal={handleResetOriginal}
              pageFit={pageFit}
              onPageFitChange={setPageFit}
              compactionTier={compactionTier}
              onCompactionTierChange={setCompactionTier}
            />
          </section>

        </div>
      </main>

      {/* Modals & Drawers */}
      <InputDrawer
        isOpen={isInputOpen}
        onClose={() => setIsInputOpen(false)}
        jobDescription={jobDescription}
        onSaveJobDescription={setJobDescription}
        onLoadSample={handleResetOriginal}
        onParsedResume={handleParsedResume}
        onNotify={notify}
      />

      <StructureInspectorModal
        isOpen={isStructureOpen}
        onClose={() => setIsStructureOpen(false)}
        structuredModel={resumeHistory.structuredResume}
        onEditText={resumeHistory.onEditText}
        onChangeKind={resumeHistory.onChangeKind}
        onSplitLine={resumeHistory.onSplitLine}
        onMergeAdjacent={resumeHistory.onMergeAdjacent}
        onDeleteLine={resumeHistory.onDeleteLine}
        onUndo={resumeHistory.onUndo}
        onRedo={resumeHistory.onRedo}
        canUndo={resumeHistory.canUndo}
        canRedo={resumeHistory.canRedo}
        manuallyEditedLineIds={resumeHistory.manuallyEditedLineIds}
        onConfirm={() => {
          notify('Resume structure confirmed.', 'success');
          setIsStructureOpen(false);
        }}
      />

      <FinalResumeReviewModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        structuredResume={resumeHistory.structuredResume}
        resumeLines={resumeLines}
        compactionTier={compactionTier}
        pageFit={pageFit}
        keywordMatch={keywordMatch}
        recommendations={recommendations}
        actionHistory={actionHistory}
        onNotify={notify}
      />

      <StaleRecommendationModal
        isOpen={!!staleData}
        onClose={() => setStaleData(null)}
        staleData={staleData}
        onForceApply={(rec) => {
          const targetLine = resumeLines.find((l) => l.id === rec.targetLineId);
          if (targetLine) {
            applyRecommendation(rec, targetLine);
          }
          setStaleData(null);
        }}
        onRecalculate={(rec) => {
          // Future enhancement: trigger a single-line AI re-analysis here
          notify('Recalculate triggered (coming soon).', 'info');
          setStaleData(null);
        }}
      />

      {/* Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default App;
