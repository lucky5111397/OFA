import { Router } from 'express';
import healthRoutes from './health.routes.js';
import resumeRoutes from './resume.routes.js';
import analysisRoutes from './analysis.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/resume', resumeRoutes);
router.use('/analysis', analysisRoutes);

export default router;

