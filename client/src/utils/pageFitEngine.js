/**
 * Deterministic Page-Fit Engine (Phase 3 Hardened)
 * 
 * Strict Product Requirement:
 * THE FINAL RESUME PDF MUST ALWAYS BE EXACTLY ONE A4 PAGE.
 * 
 * Physical A4 Dimensions:
 * - Width: 210mm (~794px at standard 96 DPI screen resolution)
 * - Height: 297mm (~1123px at standard 96 DPI screen resolution)
 * - Printable points: 595.28pt x 841.89pt
 */

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

// Conversion factor: 1mm = 96 / 25.4 px = 3.779527559px
export const MM_TO_PX = 96 / 25.4;
export const A4_HEIGHT_PX = Math.round(A4_HEIGHT_MM * MM_TO_PX); // ~1123px
export const A4_WIDTH_PX = Math.round(A4_WIDTH_MM * MM_TO_PX);   // ~794px

/**
 * Predefined Bounded Compaction Tiers
 * Strict Rules:
 * - Body font is NEVER reduced below 12px (9pt)
 * - Line height is NEVER reduced below 1.25
 * - Section margin is NEVER reduced below 7px
 * - Page vertical padding is NEVER reduced below 11mm
 */
export const COMPACTION_PRESETS = {
  comfortable: {
    id: 'comfortable',
    label: 'Comfortable',
    description: 'Generous whitespace for standard-length resumes',
    paddingV_mm: 18,
    paddingH_mm: 20,
    fontSize: {
      name: '22px',
      contact: '11px',
      sectionTitle: '13px',
      subheading: '12.5px',
      body: '12.5px'
    },
    lineHeight: 1.45,
    spacing: {
      sectionMt: '14px',
      subheadingMt: '6px',
      bulletMb: '4px',
      paragraphMb: '6px'
    }
  },
  compact: {
    id: 'compact',
    label: 'Compact',
    description: 'Reduced spacing to accommodate dense content safely',
    paddingV_mm: 14,
    paddingH_mm: 16,
    fontSize: {
      name: '20px',
      contact: '10.5px',
      sectionTitle: '12px',
      subheading: '12px',
      body: '12px'
    },
    lineHeight: 1.35,
    spacing: {
      sectionMt: '10px',
      subheadingMt: '4px',
      bulletMb: '2.5px',
      paragraphMb: '4px'
    }
  },
  dense: {
    id: 'dense',
    label: 'Dense (Min Safe Limit)',
    description: 'Strict professional compaction limits (minimum 9pt font)',
    paddingV_mm: 11, // Minimum safe vertical padding (~42px)
    paddingH_mm: 14,
    fontSize: {
      name: '18px',
      contact: '10px',
      sectionTitle: '11.5px',
      subheading: '11.5px',
      body: '12px' // Absolute professional minimum: 12px / 9pt
    },
    lineHeight: 1.25, // Absolute minimum line height
    spacing: {
      sectionMt: '7px',
      subheadingMt: '3px',
      bulletMb: '1.5px',
      paragraphMb: '2.5px'
    }
  }
};

/**
 * Calculates page-fit metrics from actual DOM measurements of the rendered A4 resume.
 * 
 * @param {HTMLElement} pageEl - The A4 page DOM element (width: 210mm, height: 297mm)
 * @param {HTMLElement} contentEl - The inner content container holding all resume lines
 * @param {string} compactionTier - Current active preset ('comfortable' | 'compact' | 'dense')
 * @returns {Object} Page fit state with status, fill percentage, and overflow line details
 */
export function measurePageFit(pageEl, contentEl, compactionTier = 'comfortable') {
  if (!pageEl || !contentEl) {
    return {
      status: 'FIT',
      fillPercentage: 50,
      usableHeightPx: 1000,
      contentHeightPx: 500,
      overflowPx: 0,
      overflowLineId: null,
      compactionLimitReached: false
    };
  }

  const preset = COMPACTION_PRESETS[compactionTier] || COMPACTION_PRESETS.comfortable;
  const paddingV_px = Math.round(preset.paddingV_mm * MM_TO_PX);
  const usableHeightPx = A4_HEIGHT_PX - (paddingV_px * 2);

  // Measure actual rendered height of content inside the A4 paper
  const contentHeightPx = contentEl.scrollHeight || contentEl.getBoundingClientRect().height;
  const overflowPx = Math.max(0, contentHeightPx - usableHeightPx);
  const fillRatio = contentHeightPx / usableHeightPx;
  const fillPercentage = Math.round(fillRatio * 100);

  // Find the exact line element where overflow begins
  let overflowLineId = null;
  if (overflowPx > 0 && contentEl.children) {
    for (const child of Array.from(contentEl.children)) {
      const childBottom = child.offsetTop + child.offsetHeight;
      if (childBottom > usableHeightPx) {
        overflowLineId = child.id || null;
        break;
      }
    }
  }

  let status = 'FIT';
  if (fillRatio > 1.00) {
    status = 'OVERFLOW';
  } else if (fillRatio > 0.92) {
    status = 'NEAR_LIMIT';
  }

  return {
    status, // 'FIT' | 'NEAR_LIMIT' | 'OVERFLOW'
    fillPercentage,
    usableHeightPx,
    contentHeightPx: Math.round(contentHeightPx),
    overflowPx: Math.round(overflowPx),
    overflowLineId,
    compactionTier,
    compactionLimitReached: compactionTier === 'dense' && status === 'OVERFLOW'
  };
}
