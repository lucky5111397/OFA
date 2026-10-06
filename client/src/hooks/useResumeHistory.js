import { useState, useCallback } from 'react';
import {
  cloneResume,
  editLineText,
  changeLineKind,
  splitLine,
  mergeAdjacentLines,
  deleteLine
} from '../utils/resumeModelOperations';

/**
 * useResumeHistory Hook (Phase 3)
 * Provides authoritative single-source-of-truth state management with immutable undo/redo history.
 */
export function useResumeHistory(initialModel) {
  const [present, setPresent] = useState(() => cloneResume(initialModel));
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [manuallyEditedLineIds, setManuallyEditedLineIds] = useState(new Set());

  // Helper to commit a state transition immutably
  const commit = useCallback((nextModel, affectedLineIds = []) => {
    setPast((prevPast) => [...prevPast, cloneResume(present)]);
    setFuture([]); // Clear redo stack on new action
    setPresent(nextModel);

    if (affectedLineIds.length > 0) {
      setManuallyEditedLineIds((prev) => {
        const next = new Set(prev);
        affectedLineIds.forEach((id) => next.add(id));
        return next;
      });
    }
  }, [present]);

  // 1. Edit text
  const onEditText = useCallback((lineId, newText) => {
    const updated = editLineText(present, lineId, newText);
    commit(updated, [lineId]);
  }, [present, commit]);

  // 2. Change kind
  const onChangeKind = useCallback((lineId, newKind) => {
    const updated = changeLineKind(present, lineId, newKind);
    commit(updated, [lineId]);
  }, [present, commit]);

  // 3. Split line
  const onSplitLine = useCallback((lineId, splitAt) => {
    const updated = splitLine(present, lineId, splitAt);
    commit(updated, [lineId]);
  }, [present, commit]);

  // 4. Merge adjacent lines
  const onMergeAdjacent = useCallback((lineId) => {
    const updated = mergeAdjacentLines(present, lineId);
    commit(updated, [lineId]);
  }, [present, commit]);

  // 5. Delete line
  const onDeleteLine = useCallback((lineId) => {
    const updated = deleteLine(present, lineId);
    commit(updated, [lineId]);
  }, [present, commit]);

  // 6. Undo
  const onUndo = useCallback(() => {
    if (past.length === 0) return;

    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);

    setPast(newPast);
    setFuture((prevFuture) => [cloneResume(present), ...prevFuture]);
    setPresent(previous);
  }, [past, present]);

  // 7. Redo
  const onRedo = useCallback(() => {
    if (future.length === 0) return;

    const next = future[0];
    const newFuture = future.slice(1);

    setPast((prevPast) => [...prevPast, cloneResume(present)]);
    setFuture(newFuture);
    setPresent(next);
  }, [future, present]);

  // Replace model entirely (e.g. after fresh parse or reset or session restore)
  const setModel = useCallback((newModel, isReset = false, restoredEditedIds = []) => {
    setPresent(cloneResume(newModel));
    setPast([]);
    setFuture([]);
    if (isReset) {
      setManuallyEditedLineIds(new Set());
    } else if (restoredEditedIds.length > 0) {
      setManuallyEditedLineIds(new Set(restoredEditedIds));
    }
  }, []);

  return {
    structuredResume: present,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    pastCount: past.length,
    futureCount: future.length,
    manuallyEditedLineIds,
    onEditText,
    onChangeKind,
    onSplitLine,
    onMergeAdjacent,
    onDeleteLine,
    onUndo,
    onRedo,
    setModel,
    originalResume: past.length > 0 ? past[0] : present
  };
}

