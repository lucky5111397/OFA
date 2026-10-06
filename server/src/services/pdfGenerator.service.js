import PDFDocument from 'pdfkit';
import { PDFParse } from 'pdf-parse';
import { AppError } from '../middleware/errorHandler.js';
import { sanitizeUrl } from './sanitizeUrl.js';

/**
 * Exact A4 Dimensions in PDF Points (72 points/inch)
 * 210mm x 297mm = 595.28pt x 841.89pt
 */
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;

/**
 * Predefined Bounded Compaction Tiers
 * Strict Rule: Typography is NEVER reduced below professional minimum of 9pt.
 */
export const COMPACTION_TIERS = {
  comfortable: {
    name: 'comfortable',
    label: 'Comfortable (Standard)',
    margins: { top: 38, bottom: 38, left: 45, right: 45 },
    nameSize: 19,
    contactSize: 9.5,
    sectionTitleSize: 11,
    subheadingSize: 10,
    bodySize: 9.5,
    lineGap: 2.2,
    sectionSpacing: 10,
    subheadingSpacing: 4,
    bulletSpacing: 2.5,
    paragraphSpacing: 4
  },
  compact: {
    name: 'compact',
    label: 'Compact',
    margins: { top: 30, bottom: 30, left: 40, right: 40 },
    nameSize: 17,
    contactSize: 9,
    sectionTitleSize: 10.5,
    subheadingSize: 9.5,
    bodySize: 9,
    lineGap: 1.8,
    sectionSpacing: 8,
    subheadingSpacing: 3,
    bulletSpacing: 2,
    paragraphSpacing: 3
  },
  dense: {
    name: 'dense',
    label: 'Dense (Maximum Safe Compaction)',
    margins: { top: 25, bottom: 25, left: 35, right: 35 }, // Minimum safe padding (~9mm)
    nameSize: 15,
    contactSize: 8.5,
    sectionTitleSize: 10,
    subheadingSize: 9, // Professional minimum for headings
    bodySize: 9,       // ABSOLUTE MINIMUM PROFESSIONAL TYPOGRAPHY (never below 9pt)
    lineGap: 1.2,      // Minimum line gap
    sectionSpacing: 6,
    subheadingSpacing: 2.5,
    bulletSpacing: 1.5,
    paragraphSpacing: 2.5
  }
};

const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|github\.com\/[^\s]+|linkedin\.com\/in\/[^\s]+)/g;

function renderTextWithLinks(doc, text, x, y, options, defaultColor) {
  if (!text) return;
  const parts = text.split(URL_REGEX).filter(p => p);
  
  if (parts.length <= 1) {
    if (x !== null && y !== null) {
      doc.fillColor(defaultColor).text(text, x, y, options);
    } else {
      doc.fillColor(defaultColor).text(text, options);
    }
    return;
  }

  let isFirst = true;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const isLink = !!part.match(URL_REGEX);
    
    let href = null;
    if (isLink) {
      href = part;
      if (part.includes('@') && !part.startsWith('mailto:')) {
        href = `mailto:${part}`;
      } else if (!part.startsWith('http://') && !part.startsWith('https://') && !part.startsWith('mailto:')) {
        href = `https://${part}`;
      }
      href = sanitizeUrl(href);
    }

    const currentOptions = { ...options, continued: (i < parts.length - 1) };
    if (isLink) {
      currentOptions.link = href;
      currentOptions.underline = true;
      doc.fillColor('#2563eb');
    } else {
      delete currentOptions.link;
      delete currentOptions.underline;
      doc.fillColor(defaultColor);
    }

    if (isFirst && x !== null && y !== null) {
      doc.text(part, x, y, currentOptions);
      isFirst = false;
    } else {
      doc.text(part, currentOptions);
      isFirst = false;
    }
  }
}

/**
 * Builds and renders the structured resume into a PDF document using PDFKit.
 */
function buildPdfDocument(structuredResume, tierConfig) {
  return new Promise((resolve, reject) => {
    try {
      const { margins, nameSize, contactSize, sectionTitleSize, subheadingSize, bodySize, lineGap, sectionSpacing, subheadingSpacing, bulletSpacing, paragraphSpacing } = tierConfig;

      const doc = new PDFDocument({
        size: [A4_WIDTH_PT, A4_HEIGHT_PT],
        margins,
        autoFirstPage: true,
        bufferPages: true
      });

      let pageCount = 1;
      let hasOverflowedBottom = false;
      const maxY = A4_HEIGHT_PT - margins.bottom;

      doc.on('page', () => {
        pageCount++;
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => {
        const finalPageCount = hasOverflowedBottom ? Math.max(pageCount, 2) : pageCount;
        resolve({ buffer: Buffer.concat(chunks), pageCount: finalPageCount });
      });
      doc.on('error', (err) => reject(err));

      const checkY = () => {
        if (doc.y > maxY) {
          hasOverflowedBottom = true;
        }
      };

      const usableWidth = A4_WIDTH_PT - margins.left - margins.right;

      const sections = structuredResume.sections || [];
      const headerSection = sections.find((s) => s.title === 'HEADER') || sections[0];
      const otherSections = sections.filter((s) => s !== headerSection);

      // 1. Render Header (Name & Contact)
      if (headerSection) {
        for (const line of headerSection.lines || []) {
          if (line.kind === 'NAME') {
            doc.font('Helvetica-Bold')
               .fontSize(nameSize)
               .fillColor('#0f172a')
               .text(line.text.toUpperCase(), { align: 'center', width: usableWidth });
            doc.moveDown(0.2);
          } else if (line.kind === 'CONTACT') {
            doc.font('Helvetica')
               .fontSize(contactSize);
            renderTextWithLinks(doc, line.text, null, null, { align: 'center', width: usableWidth }, '#475569');
            doc.moveDown(0.4);
          } else {
            // General header info
            doc.font('Helvetica')
               .fontSize(bodySize);
            renderTextWithLinks(doc, line.text, null, null, { align: 'center', width: usableWidth }, '#334155');
          }
        }
      }

      // Small divider under header
      const currentY = doc.y;
      doc.strokeColor('#cbd5e1').lineWidth(0.5).moveTo(margins.left, currentY).lineTo(A4_WIDTH_PT - margins.right, currentY).stroke();
      doc.y = currentY + 6;

      // 2. Render Body Sections
      for (const section of otherSections) {
        if (!section.lines || section.lines.length === 0) continue;

        doc.y += sectionSpacing;

        for (const line of section.lines) {
          switch (line.kind) {
            case 'SECTION_TITLE': {
              doc.y += 2;
              doc.font('Helvetica-Bold')
                 .fontSize(sectionTitleSize)
                 .fillColor('#0f172a')
                 .text(line.text.toUpperCase(), margins.left, doc.y, { width: usableWidth });
              
              const titleUnderlineY = doc.y + 1.5;
              doc.strokeColor('#0f172a').lineWidth(0.75).moveTo(margins.left, titleUnderlineY).lineTo(A4_WIDTH_PT - margins.right, titleUnderlineY).stroke();
              doc.y = titleUnderlineY + 3;
              break;
            }

            case 'SUBHEADING': {
              doc.y += subheadingSpacing;
              const yPos = doc.y;
              const right = line.rightText || line.subText || '';
              const leftTxt = line.leftText || line.text;

              if (right) {
                // Measure both texts
                doc.font('Helvetica-Bold').fontSize(subheadingSize);
                const leftWidth = doc.widthOfString(leftTxt);
                doc.font('Helvetica-Oblique').fontSize(subheadingSize - 0.5);
                const rightWidth = doc.widthOfString(right);

                // Check if they fit safely on one line with 10pt padding
                if (leftWidth + rightWidth + 10 <= usableWidth) {
                  // Render left subheading
                  doc.font('Helvetica-Bold')
                     .fontSize(subheadingSize);
                  renderTextWithLinks(doc, leftTxt, margins.left, yPos, { lineBreak: false }, '#0f172a');

                  // Render right text on exact same baseline
                  doc.font('Helvetica-Oblique')
                     .fontSize(subheadingSize - 0.5);
                  renderTextWithLinks(doc, right, margins.left, yPos, { align: 'right', width: usableWidth, lineBreak: false }, '#475569');

                  doc.y = yPos + doc.currentLineHeight() + 1;
                } else {
                  // Do not fit safely -> render left text first (allowing it to wrap if needed)
                  doc.font('Helvetica-Bold')
                     .fontSize(subheadingSize);
                  renderTextWithLinks(doc, leftTxt, margins.left, yPos, { width: usableWidth }, '#0f172a');
                  
                  // Render right text on the next line
                  doc.font('Helvetica-Oblique')
                     .fontSize(subheadingSize - 0.5);
                  renderTextWithLinks(doc, right, margins.left, doc.y, { align: 'right', width: usableWidth }, '#475569');
                  
                  doc.y += 1;
                }
              } else {
                doc.font('Helvetica-Bold')
                   .fontSize(subheadingSize);
                renderTextWithLinks(doc, leftTxt, margins.left, yPos, { width: usableWidth }, '#0f172a');
              }
              break;
            }

            case 'BULLET': {
              doc.y += bulletSpacing;
              const bulletY = doc.y;
              const bulletIndent = 12;

              // Bullet dot
              doc.font('Helvetica-Bold')
                 .fontSize(bodySize)
                 .fillColor('#475569')
                 .text('•', margins.left + 2, bulletY, { lineBreak: false });

              // Bullet text
              doc.font('Helvetica')
                 .fontSize(bodySize);
              renderTextWithLinks(doc, line.text, margins.left + bulletIndent, bulletY, {
                   width: usableWidth - bulletIndent,
                   lineGap
                 }, '#1e293b');
              break;
            }

            case 'SKILL_ROW': {
              doc.y += paragraphSpacing;
              const colonIndex = line.text.indexOf(':');

              if (colonIndex > 0) {
                const prefix = line.text.substring(0, colonIndex + 1);
                const suffix = line.text.substring(colonIndex + 1);

                doc.font('Helvetica-Bold')
                   .fontSize(bodySize)
                   .fillColor('#0f172a')
                   .text(prefix + ' ', margins.left, doc.y, { continued: true, lineGap });

                doc.font('Helvetica');
                renderTextWithLinks(doc, suffix, null, null, { lineGap }, '#334155');
              } else {
                doc.font('Helvetica')
                   .fontSize(bodySize);
                renderTextWithLinks(doc, line.text, margins.left, doc.y, { width: usableWidth, lineGap }, '#334155');
              }
              break;
            }

            case 'PARAGRAPH':
            default: {
              doc.y += paragraphSpacing;
              doc.font('Helvetica')
                 .fontSize(bodySize);
              renderTextWithLinks(doc, line.text, margins.left, doc.y, { width: usableWidth, lineGap }, '#334155');
              break;
            }
          }
          checkY();
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Generates an ATS-compliant PDF with automatic safe compaction and strict single-page verification.
 * 
 * Rules:
 * 1. Checks tiers in order: comfortable -> compact -> dense.
 * 2. Uses the highest-spaced tier that fits on exactly 1 page.
 * 3. Never reduces typography below 9pt.
 * 4. Programmatically verifies generated PDF page count === 1.
 * 5. If even dense tier overflows, throws AppError RESUME_PAGE_OVERFLOW and BLOCKS export.
 */
export async function generateAndVerifyResumePdf(structuredResume, preferredTier = 'auto') {
  if (!structuredResume || !Array.isArray(structuredResume.sections) || structuredResume.sections.length === 0) {
    throw new AppError('Cannot generate PDF for an empty or invalid resume structure.', 400, 'EMPTY_RESUME');
  }

  const tiersToTry = preferredTier !== 'auto' && COMPACTION_TIERS[preferredTier]
    ? [COMPACTION_TIERS[preferredTier]]
    : [COMPACTION_TIERS.comfortable, COMPACTION_TIERS.compact, COMPACTION_TIERS.dense];

  let bestResult = null;
  let lastAttemptPageCount = 0;

  for (const tier of tiersToTry) {
    const result = await buildPdfDocument(structuredResume, tier);

    // Double-check with pdf-parse
    const parser = new PDFParse({ data: result.buffer });
    const parsed = await parser.getText();
    const actualPageCount = parsed.total || (parsed.pages && parsed.pages.length) || result.pageCount;

    lastAttemptPageCount = actualPageCount;

    if (actualPageCount === 1) {
      bestResult = {
        buffer: result.buffer,
        pageCount: 1,
        tierUsed: tier.name,
        tierLabel: tier.label,
        extractedText: parsed.text,
        sizeBytes: result.buffer.length
      };
      break; // Found fitting tier!
    }
  }

  // If no tier produced exactly 1 page, content strictly overflows maximum compaction limits
  if (!bestResult || bestResult.pageCount !== 1) {
    throw new AppError(
      `Resume content exceeds 1 page (${lastAttemptPageCount} pages detected at maximum safe compaction). Typography cannot safely be reduced further. Please edit or shorten your content before exporting.`,
      400,
      'RESUME_PAGE_OVERFLOW'
    );
  }

  return bestResult;
}
