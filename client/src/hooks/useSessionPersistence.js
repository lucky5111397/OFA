import { useEffect, useRef, useState } from 'react';

const SESSION_KEY = 'ofa_session_v1';

export function useSessionPersistence({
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
}) {
  const [isRestored, setIsRestored] = useState(false);
  const debounceTimer = useRef(null);
  const isInitialMount = useRef(true);

  // 1. Restore on Mount
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        
        // Simple schema validation
        if (parsed && typeof parsed === 'object' && parsed.version === 1) {
          if (parsed.structuredResume) {
            resumeHistory.setModel(parsed.structuredResume, false, parsed.manuallyEditedLineIds || []);
          }
          if (parsed.recommendations) setRecommendations(parsed.recommendations);
          if (parsed.jobDescription) setJobDescription(parsed.jobDescription);
          if (parsed.keywordMatch) setKeywordMatch(parsed.keywordMatch);
          if (parsed.actionHistory) setActionHistory(parsed.actionHistory);
          if (parsed.recommendationModifiedLineIds) {
            setRecommendationModifiedLineIds(new Set(parsed.recommendationModifiedLineIds));
          }
          if (parsed.compactionTier) setCompactionTier(parsed.compactionTier);
        } else {
          // Incompatible or missing version
          sessionStorage.removeItem(SESSION_KEY);
        }
      }
    } catch (e) {
      console.warn('Failed to restore OFA session:', e);
      sessionStorage.removeItem(SESSION_KEY);
    } finally {
      setIsRestored(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Debounced Save on Change
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (!isRestored) return;

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      try {
        const sessionData = {
          version: 1,
          structuredResume: resumeHistory.structuredResume,
          manuallyEditedLineIds: Array.from(resumeHistory.manuallyEditedLineIds || []),
          recommendations,
          jobDescription,
          keywordMatch,
          actionHistory,
          recommendationModifiedLineIds: Array.from(recommendationModifiedLineIds),
          compactionTier
        };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
      } catch (e) {
        console.warn('Failed to save OFA session:', e);
      }
    }, 1000); // 1-second debounce

    return () => clearTimeout(debounceTimer.current);
  }, [
    isRestored,
    resumeHistory.structuredResume,
    resumeHistory.manuallyEditedLineIds,
    recommendations,
    jobDescription,
    keywordMatch,
    actionHistory,
    recommendationModifiedLineIds,
    compactionTier
  ]);

  const clearSession = () => {
    sessionStorage.removeItem(SESSION_KEY);
  };

  return { isRestored, clearSession };
}
