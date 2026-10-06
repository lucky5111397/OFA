import React, { useState, useEffect } from 'react';
import { 
  X, 
  Layers, 
  CheckCircle2, 
  Undo2, 
  Redo2, 
  Trash2, 
  Split, 
  Merge, 
  Edit3,
  Check,
  AlertCircle
} from 'lucide-react';
import { Badge } from '../Common/Badge';
import { LINE_KINDS } from '../../utils/resumeModelOperations';

export const StructureInspectorModal = ({
  isOpen,
  onClose,
  structuredModel,
  onEditText,
  onChangeKind,
  onSplitLine,
  onMergeAdjacent,
  onDeleteLine,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  manuallyEditedLineIds = new Set(),
  onConfirm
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

  const [editingLineId, setEditingLineId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [filterKind, setFilterKind] = useState('ALL');

  if (!isOpen) return null;

  const kindVariants = {
    NAME: 'purple',
    CONTACT: 'default',
    SECTION_TITLE: 'primary',
    SUBHEADING: 'warning',
    BULLET: 'success',
    PARAGRAPH: 'default',
    SKILL_ROW: 'primary',
  };

  const sections = structuredModel?.sections || [];
  const allLines = sections.flatMap((sec) =>
    (sec.lines || []).map((l) => ({ ...l, sectionTitle: sec.title, sectionId: sec.id }))
  );

  const filteredLines = filterKind === 'ALL' 
    ? allLines 
    : allLines.filter((l) => l.kind === filterKind);

  // Stats calculation
  const kindCounts = allLines.reduce((acc, l) => {
    acc[l.kind] = (acc[l.kind] || 0) + 1;
    return acc;
  }, {});

  const handleStartEdit = (line) => {
    setEditingLineId(line.id);
    setEditingText(line.text);
  };

  const handleSaveEdit = (lineId) => {
    if (editingText.trim().length > 0) {
      onEditText(lineId, editingText.trim());
    }
    setEditingLineId(null);
  };

  const handleCancelEdit = () => {
    setEditingLineId(null);
    setEditingText('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-5xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Structure Editor & Line Inspector
                </h3>
                <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                  Phase 3
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Authoritative structured model • Single source of truth • Full edit history
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Undo Button */}
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 disabled:hover:bg-white transition flex items-center gap-1 text-xs font-medium shadow-xs"
              title="Undo last structure edit (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" />
              <span className="hidden sm:inline">Undo</span>
            </button>

            {/* Redo Button */}
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 disabled:hover:bg-white transition flex items-center gap-1 text-xs font-medium shadow-xs"
              title="Redo undone edit (Ctrl+Y)"
            >
              <Redo2 className="w-4 h-4" />
              <span className="hidden sm:inline">Redo</span>
            </button>

            {/* Close button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toolbar & Filter Summary */}
        <div className="p-3 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 font-medium mr-1">Filter Kind:</span>
            <button
              onClick={() => setFilterKind('ALL')}
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition ${
                filterKind === 'ALL'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All ({allLines.length})
            </button>
            {Object.entries(kindCounts).map(([kind, count]) => (
              <button
                key={kind}
                onClick={() => setFilterKind(kind)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition ${
                  filterKind === kind
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {kind} ({count})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            {manuallyEditedLineIds.size > 0 && (
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                {manuallyEditedLineIds.size} lines modified
              </span>
            )}
            <span>{sections.length} sections</span>
          </div>
        </div>

        {/* Interactive Lines Table */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {sections.map((section) => {
            const sectionLines = section.lines || [];
            const displayLines = filterKind === 'ALL'
              ? sectionLines
              : sectionLines.filter((l) => l.kind === filterKind);

            if (displayLines.length === 0) return null;

            return (
              <div 
                key={section.id} 
                className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs"
              >
                {/* Section Header */}
                <div className="bg-slate-50/80 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-slate-400 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                      {section.id}
                    </span>
                    <span className="font-bold text-xs text-slate-800 uppercase tracking-wide">
                      {section.title}
                    </span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      ({sectionLines.length} {sectionLines.length === 1 ? 'line' : 'lines'})
                    </span>
                  </div>
                </div>

                {/* Section Lines Table */}
                <table className="w-full text-left text-xs border-collapse">
                  <tbody className="divide-y divide-slate-100">
                    {displayLines.map((line, idx) => {
                      const isEditing = editingLineId === line.id;
                      const isModified = manuallyEditedLineIds.has(line.id);
                      const isLastInSection = idx === sectionLines.length - 1;

                      return (
                        <tr 
                          key={line.id} 
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isModified ? 'bg-emerald-50/40' : ''
                          }`}
                        >
                          {/* Line ID & Modified Pill */}
                          <td className="py-2.5 px-3 w-28 align-top font-mono text-[11px] text-slate-500">
                            <div className="flex items-center gap-1.5">
                              <span>{line.id}</span>
                              {isModified && (
                                <span 
                                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200"
                                  title="Modified line"
                                />
                              )}
                            </div>
                          </td>

                          {/* Kind Selector Dropdown */}
                          <td className="py-2.5 px-2 w-36 align-top">
                            <select
                              value={line.kind}
                              onChange={(e) => onChangeKind(line.id, e.target.value)}
                              className="text-[11px] font-medium bg-white border border-slate-200 rounded-md px-1.5 py-1 text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer shadow-2xs"
                            >
                              {LINE_KINDS.map((k) => (
                                <option key={k} value={k}>
                                  {k}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Line Content & In-Place Editing */}
                          <td className="py-2.5 px-3 align-top text-slate-800">
                            {isEditing ? (
                              <div className="space-y-2">
                                <textarea
                                  value={editingText}
                                  onChange={(e) => setEditingText(e.target.value)}
                                  className="w-full p-2 text-xs border border-blue-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white resize-y font-sans leading-relaxed"
                                  rows={2}
                                  autoFocus
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => handleSaveEdit(line.id)}
                                    className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs transition"
                                  >
                                    <Check className="w-3 h-3" />
                                    Save
                                  </button>
                                  <button
                                    onClick={handleCancelEdit}
                                    className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-medium transition"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div className="leading-relaxed font-sans text-slate-800">
                                  {line.text}
                                </div>
                                {line.rightText && (
                                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                                    [Right-aligned: {line.rightText}]
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Actions: Edit, Split, Merge, Delete */}
                          <td className="py-2.5 px-3 w-40 align-top text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              {/* Edit Text */}
                              {!isEditing && (
                                <button
                                  onClick={() => handleStartEdit(line)}
                                  className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-blue-600 transition"
                                  title="Edit text"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Split Line */}
                              <button
                                onClick={() => onSplitLine(line.id)}
                                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-indigo-600 transition"
                                title="Split line into two (at period or sentence boundary)"
                              >
                                <Split className="w-3.5 h-3.5" />
                              </button>

                              {/* Merge with Next */}
                              <button
                                onClick={() => onMergeAdjacent(line.id)}
                                disabled={isLastInSection}
                                className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-emerald-600 disabled:opacity-30 disabled:hover:bg-transparent transition"
                                title={isLastInSection ? 'Cannot merge across section boundaries' : 'Merge with next line'}
                              >
                                <Merge className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Line */}
                              <button
                                onClick={() => onDeleteLine(line.id)}
                                className="p-1.5 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                                title="Delete line"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Deterministic classification active • All edits update live A4 preview instantly</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
            >
              Close
            </button>
            <button
              onClick={() => {
                if (onConfirm) onConfirm();
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
            >
              Confirm & Return to Workspace
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
