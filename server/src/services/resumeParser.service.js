import { extractTextFromFile } from './textExtractor.service.js';
import { classifyResumeText, LINE_KINDS } from './resumeClassifier.service.js';

export { LINE_KINDS };

/**
 * Parses resume from either an uploaded file buffer or raw text string.
 */
export async function parseResume({ file, rawText }) {
  let text = '';
  let metadata = {};

  if (file && file.buffer) {
    const extracted = await extractTextFromFile({
      buffer: file.buffer,
      originalname: file.originalname,
      mimetype: file.mimetype
    });
    text = extracted.rawText;
    metadata = {
      fileType: extracted.fileType,
      fileName: file.originalname,
      fileSize: file.size,
      pages: extracted.pages
    };
  } else if (rawText && typeof rawText === 'string') {
    text = rawText.trim();
    metadata = {
      fileType: 'pasted_text',
      length: text.length
    };
  }

  const structured = classifyResumeText(text);

  return {
    ...structured,
    metadata
  };
}

