import { parseResume as parseResumeService } from '../services/resumeParser.service.js';
import { generateAndVerifyResumePdf } from '../services/pdfGenerator.service.js';
import { AppError } from '../middleware/errorHandler.js';

export const parseResume = async (req, res, next) => {
  try {
    const file = req.file;
    const rawText = req.body?.rawText;

    if (!file && (!rawText || !rawText.trim())) {
      throw new AppError(
        'Please provide a resume by uploading a PDF/DOCX file or pasting your resume text.',
        400,
        'MISSING_RESUME_INPUT'
      );
    }

    const structuredResume = await parseResumeService({ file, rawText });

    if (!structuredResume.sections || structuredResume.sections.length === 0) {
      throw new AppError(
        'Could not identify text lines in the resume. Please check the document format or paste text directly.',
        400,
        'NO_LINES_PARSED'
      );
    }

    res.json({
      success: true,
      message: 'Resume parsed successfully.',
      data: structuredResume
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PDF Export Endpoint:
 * Strictly generates an ATS-compliant PDF and verifies page count === 1.
 * Blocks export if content exceeds 1 page.
 */
export const exportResumePdf = async (req, res, next) => {
  try {
    const { structuredResume, compactionTier } = req.body;

    if (!structuredResume || !Array.isArray(structuredResume.sections) || structuredResume.sections.length === 0) {
      throw new AppError(
        'Please provide a valid structured resume model to export.',
        400,
        'INVALID_RESUME_MODEL'
      );
    }

    const result = await generateAndVerifyResumePdf(structuredResume, compactionTier || 'auto');

    if (result.pageCount !== 1) {
      throw new AppError(
        `PDF generation produced ${result.pageCount} pages. Export blocked: Resume must be exactly one A4 page.`,
        400,
        'RESUME_PAGE_OVERFLOW'
      );
    }

    const safeName = (structuredResume.name || 'Resume').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${safeName}_ATS.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', result.buffer.length);
    res.setHeader('X-Page-Count', '1');
    res.setHeader('X-Compaction-Tier', result.tierUsed);
    res.setHeader('Access-Control-Expose-Headers', 'X-Page-Count, X-Compaction-Tier, Content-Disposition');

    res.status(200).send(result.buffer);
  } catch (error) {
    next(error);
  }
};

/**
 * Page-Fit Status Check Endpoint:
 * Verifies whether the provided resume structure fits cleanly on exactly 1 page.
 */
export const checkResumePageFit = async (req, res, next) => {
  try {
    const { structuredResume, compactionTier } = req.body;

    if (!structuredResume || !Array.isArray(structuredResume.sections)) {
      throw new AppError('Invalid resume structure.', 400, 'INVALID_RESUME_MODEL');
    }

    try {
      const result = await generateAndVerifyResumePdf(structuredResume, compactionTier || 'auto');
      res.json({
        success: true,
        fits: true,
        pageCount: 1,
        tierUsed: result.tierUsed,
        tierLabel: result.tierLabel,
        message: 'Resume fits cleanly on exactly 1 A4 page.'
      });
    } catch (err) {
      if (err.code === 'RESUME_PAGE_OVERFLOW') {
        res.json({
          success: true,
          fits: false,
          pageCount: 2,
          message: err.message
        });
      } else {
        throw err;
      }
    }
  } catch (error) {
    next(error);
  }
};
