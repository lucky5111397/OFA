import { Router } from 'express';
import { analyzeResumeAndJob, getProviderStatus } from '../controllers/analysis.controller.js';
import { rateLimiter } from '../middleware/rateLimiter.js';
import { aiCircuitBreaker } from '../middleware/aiCircuitBreaker.js';

const router = Router();

const strictLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many analysis requests, please try again later.' });

router.post('/analyze', strictLimiter, aiCircuitBreaker, analyzeResumeAndJob);
router.get('/providers', getProviderStatus);

export default router;
