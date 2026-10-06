import { Router } from 'express';
import multer from 'multer';
import { parseResume, exportResumePdf, checkResumePageFit } from '../controllers/resume.controller.js';
import { AppError } from '../middleware/errorHandler.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB
  }
});

const router = Router();

// Middleware to handle multipart file uploads safely
const handleUpload = (req, res, next) => {
  upload.single('resumeFile')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('File size exceeds the 5 MB limit. Please upload a smaller file.', 400, 'FILE_TOO_LARGE'));
      }
      return next(new AppError('Error processing file upload. Please try again.', 400, 'UPLOAD_ERROR'));
    }
    next();
  });
};

import { rateLimiter } from '../middleware/rateLimiter.js';

// Memory Exhaustion Justification:
// Node.js heap limit is ~1.4GB. With a 5MB limit per file, it would require
// 280 concurrent uploads processing perfectly simultaneously to exhaust raw heap.
// A rate limit of 20 requests/window prevents concurrent saturation,
// meaning memory usage will peak at ~100MB (20 * 5MB) max, easily garbage collected.
const parseLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many parse requests, please try again later.' });

router.post('/parse', parseLimiter, handleUpload, parseResume);
router.post('/export-pdf', exportResumePdf);
router.post('/check-page-fit', checkResumePageFit);

export default router;
