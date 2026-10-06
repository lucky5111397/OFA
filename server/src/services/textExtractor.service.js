import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import { AppError } from '../middleware/errorHandler.js';

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Extracts raw text from an uploaded file buffer (PDF, DOCX, TXT) or raw string.
 * Strictly validates file size, file types, and detects scanned/empty documents.
 */
export async function extractTextFromFile({ buffer, originalname, mimetype }) {
  if (!buffer || buffer.length === 0) {
    throw new AppError('The uploaded file is empty. Please choose a valid resume file.', 400, 'EMPTY_FILE');
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new AppError('File size exceeds the 5 MB limit. Please upload a smaller resume.', 400, 'FILE_TOO_LARGE');
  }

  const filename = (originalname || '').toLowerCase();
  const mime = (mimetype || '').toLowerCase();

  // 1. PDF Extraction
  if (filename.endsWith('.pdf') || mime.includes('pdf')) {
    try {
      const parser = new PDFParse({ data: buffer });
      const data = await parser.getText();
      const text = (data.text || '').replace(/-- \d+ of \d+ --/g, '').trim();

      if (!text || text.length === 0) {
        throw new AppError(
          'This PDF appears to be empty or contains scanned image text without selectable characters. Please paste your resume text directly.',
          400,
          'SCANNED_OR_EMPTY_PDF'
        );
      }

      if (text.length < 50) {
        throw new AppError(
          'Extracted PDF text is too short (< 50 characters). If this is a scanned document, please paste your resume text directly.',
          400,
          'SCANNED_PDF'
        );
      }

      return {
        rawText: data.text,
        fileType: 'pdf',
        pages: data.numpages || 1
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      // Do not expose raw pdf-parse internals
      throw new AppError(
        'Unable to parse this PDF document. If it is password-protected or scanned, please paste your resume text directly.',
        400,
        'PDF_PARSE_FAILED'
      );
    }
  }

  // 2. DOCX Extraction
  if (filename.endsWith('.docx') || mime.includes('wordprocessingml') || mime.includes('officedocument')) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      const text = (result.value || '').trim();

      if (!text || text.length === 0) {
        throw new AppError(
          'The DOCX file does not contain readable text. Please check the document or paste your resume text directly.',
          400,
          'EMPTY_DOCX'
        );
      }

      return {
        rawText: result.value,
        fileType: 'docx',
        messages: result.messages || []
      };
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        'Unable to read this DOCX document. Please paste your resume text directly.',
        400,
        'DOCX_PARSE_FAILED'
      );
    }
  }

  // 3. Plain Text / TXT
  if (filename.endsWith('.txt') || mime.includes('text/plain')) {
    const text = buffer.toString('utf-8').trim();
    if (!text) {
      throw new AppError('The text file is empty. Please provide a valid resume file.', 400, 'EMPTY_TXT');
    }
    return {
      rawText: text,
      fileType: 'txt'
    };
  }

  // Unsupported type
  throw new AppError(
    'Unsupported file format. Please upload a PDF (.pdf), Word document (.docx), or plain text (.txt) file.',
    400,
    'UNSUPPORTED_FILE_TYPE'
  );
}
