import React, { useRef, useLayoutEffect, useEffect } from 'react';
import { COMPACTION_PRESETS, measurePageFit, MM_TO_PX, A4_HEIGHT_PX } from '../../utils/pageFitEngine';
import { sanitizeUrl } from '../../utils/sanitizeUrl';

export const A4Page = ({
  lines,
  hoveredLineId,
  aiModifiedLineIds = new Set(),
  manualModifiedLineIds = new Set(),
  showEditorHelpers = true,
  compactionTier = 'comfortable',
  onPageFitChange
}) => {
  const pageRef = useRef(null);
  const contentRef = useRef(null);

  const preset = COMPACTION_PRESETS[compactionTier] || COMPACTION_PRESETS.comfortable;
  const paddingV_px = Math.round(preset.paddingV_mm * MM_TO_PX);
  const usableHeightPx = A4_HEIGHT_PX - (paddingV_px * 2);

  // Measure actual DOM height whenever lines or compaction tier changes
  useLayoutEffect(() => {
    if (!pageRef.current || !contentRef.current) return;

    const fitMetrics = measurePageFit(pageRef.current, contentRef.current, compactionTier);
    if (onPageFitChange) {
      onPageFitChange(fitMetrics);
    }
  }, [lines, compactionTier, onPageFitChange]);

  // Also attach ResizeObserver to detect wrapping changes from font rendering
  useEffect(() => {
    if (!contentRef.current || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      if (pageRef.current && contentRef.current) {
        const fitMetrics = measurePageFit(pageRef.current, contentRef.current, compactionTier);
        if (onPageFitChange) {
          onPageFitChange(fitMetrics);
        }
      }
    });

    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [compactionTier, onPageFitChange]);

  return (
    <div 
      ref={pageRef}
      className="bg-white mx-auto shadow-md border border-slate-300 print:shadow-none print:border-none relative transition-all duration-200 select-text"
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: `${preset.paddingV_mm}mm ${preset.paddingH_mm}mm`,
        boxSizing: 'border-box',
        color: '#0f172a'
      }}
    >
      {/* ATS Watermark / Page Indicator in editor mode */}
      {showEditorHelpers && (
        <div className="absolute top-2.5 right-5 text-[10px] text-slate-400 font-mono tracking-wider print:hidden select-none">
          A4 • SINGLE-COLUMN ATS STANDARD
        </div>
      )}

      {/* Render structured lines inside measurement container */}
      <div 
        ref={contentRef}
        className="relative"
        style={{
          lineHeight: preset.lineHeight
        }}
      >
        {lines.map((line, idx) => {
          const isTargeted = hoveredLineId === line.id;
          const isAiModified = aiModifiedLineIds.has(line.id);
          const isManualModified = manualModifiedLineIds.has(line.id);
          
          let highlightClass = '';
          if (isTargeted) {
            highlightClass = 'bg-blue-100 ring-2 ring-blue-400';
          } else if (showEditorHelpers) {
            if (isAiModified) highlightClass = 'bg-emerald-50/70 border-l-2 border-emerald-500';
            else if (isManualModified) highlightClass = 'bg-blue-50/70 border-l-2 border-blue-500';
          }

          return (
            <div 
              key={line.id} 
              id={line.id}
              className={`relative group transition-colors duration-150 rounded px-1.5 -mx-1.5 ${highlightClass}`}
            >
              {/* Badges on hover in editor mode */}
              {showEditorHelpers && (
                <div className="absolute -left-20 top-0 opacity-0 group-hover:opacity-100 flex flex-col gap-1 print:hidden pointer-events-none transition">
                  <span className="bg-slate-800 text-white text-[9px] font-mono px-1 rounded select-none text-right">
                    {line.id}
                  </span>
                  {isAiModified && (
                    <span className="bg-emerald-600 text-white text-[9px] font-semibold px-1 rounded select-none text-right">
                      OFA
                    </span>
                  )}
                  {isManualModified && !isAiModified && (
                    <span className="bg-blue-600 text-white text-[9px] font-semibold px-1 rounded select-none text-right">
                      Edited
                    </span>
                  )}
                </div>
              )}

              {/* Line content based on KIND & Compaction Preset */}
              {renderLineByKind(line, preset, showEditorHelpers)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

function renderTextWithPlaceholders(text, showEditorHelpers) {
  if (!text) return text;
  
  // Basic regex to find URLs, emails, github, linkedin
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|github\.com\/[^\s]+|linkedin\.com\/in\/[^\s]+)/g;
  const parts = text.split(urlRegex);

  const elements = parts.map((part, i) => {
    if (!part) return null;
    
    if (part.match(urlRegex)) {
      let href = part;
      if (part.includes('@') && !part.startsWith('mailto:')) {
        href = `mailto:${part}`;
      } else if (!part.startsWith('http://') && !part.startsWith('https://') && !part.startsWith('mailto:')) {
        href = `https://${part}`;
      }
      return (
        <a key={`link-${i}`} href={sanitizeUrl(href)} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline hover:text-blue-800 transition-colors">
          {part}
        </a>
      );
    }
    
    if (showEditorHelpers) {
      const pParts = part.split(/(\[[^\]]+\])/g);
      return pParts.map((p, j) => {
        if (p.startsWith('[') && p.endsWith(']')) {
          return (
            <span key={`p-${i}-${j}`} className="bg-yellow-200 text-yellow-900 px-0.5 rounded border border-yellow-300 font-medium">
              {p}
            </span>
          );
        }
        return p;
      });
    }
    
    return part;
  });

  return <>{elements}</>;
}

function renderLineByKind(line, preset, showEditorHelpers) {
  const { fontSize, spacing } = preset;

  switch (line.kind) {
    case 'NAME':
      return (
        <h1 
          className="font-bold text-center tracking-tight text-slate-900 mb-1 font-serif uppercase"
          style={{ fontSize: fontSize.name }}
        >
          {line.text}
        </h1>
      );

    case 'CONTACT':
      return (
        <div 
          className="text-center text-slate-600 mb-3 pb-1.5 border-b border-slate-200 font-sans tracking-tight"
          style={{ fontSize: fontSize.contact }}
        >
          {line.text}
        </div>
      );

    case 'SECTION_TITLE':
      return (
        <div 
          className="mb-1 pb-0.5 border-b border-slate-800"
          style={{ marginTop: spacing.sectionMt }}
        >
          <h2 
            className="font-bold uppercase tracking-wider text-slate-900 font-sans"
            style={{ fontSize: fontSize.sectionTitle }}
          >
            {renderTextWithPlaceholders(line.text, showEditorHelpers)}
          </h2>
        </div>
      );

    case 'SUBHEADING': {
      const right = line.rightText || line.subText || '';
      return (
        <div 
          className="flex justify-between items-baseline mb-0.5 font-semibold text-slate-900"
          style={{ 
            marginTop: spacing.subheadingMt,
            fontSize: fontSize.subheading 
          }}
        >
          <span className="font-semibold">{renderTextWithPlaceholders(line.leftText || line.text, showEditorHelpers)}</span>
          {right && (
            <span 
              className="text-slate-600 font-normal italic ml-2 shrink-0"
              style={{ fontSize: `calc(${fontSize.subheading} - 1px)` }}
            >
              {renderTextWithPlaceholders(right, showEditorHelpers)}
            </span>
          )}
        </div>
      );
    }

    case 'BULLET':
      return (
        <div 
          className="flex items-start text-slate-800 pl-2"
          style={{ 
            fontSize: fontSize.body,
            marginBottom: spacing.bulletMb
          }}
        >
          <span className="mr-2 text-slate-600 font-bold select-none shrink-0">•</span>
          <span className="flex-1 leading-relaxed">{renderTextWithPlaceholders(line.text, showEditorHelpers)}</span>
        </div>
      );

    case 'SKILL_ROW': {
      const colonIndex = line.text.indexOf(':');
      if (colonIndex > 0) {
        const prefix = line.text.substring(0, colonIndex + 1);
        const rest = line.text.substring(colonIndex + 1);
        return (
          <div 
            className="text-slate-800 leading-normal"
            style={{ 
              fontSize: fontSize.body,
              marginBottom: spacing.paragraphMb 
            }}
          >
            <span className="font-semibold text-slate-900">{prefix}</span>
            <span className="text-slate-700">{renderTextWithPlaceholders(rest, showEditorHelpers)}</span>
          </div>
        );
      }
      return (
        <div 
          className="text-slate-800 leading-normal"
          style={{ 
            fontSize: fontSize.body,
            marginBottom: spacing.paragraphMb 
          }}
        >
          {renderTextWithPlaceholders(line.text, showEditorHelpers)}
        </div>
      );
    }

    case 'PARAGRAPH':
    default:
      return (
        <p 
          className="text-slate-700 leading-relaxed"
          style={{ 
            fontSize: fontSize.body,
            marginBottom: spacing.paragraphMb 
          }}
        >
          {renderTextWithPlaceholders(line.text, showEditorHelpers)}
        </p>
      );
  }
}
