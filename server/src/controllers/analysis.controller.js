import { AiRouter } from '../services/ai/aiRouter.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Controller for AI-Powered ATS Analysis
 */
export const analyzeResumeAndJob = async (req, res, next) => {
  try {
    const { jobDescription, structuredResume, resumeLines, preferredProvider } = req.body;

    if (!jobDescription || typeof jobDescription !== 'string' || !jobDescription.trim()) {
      throw new AppError('Job description is required for ATS analysis.', 400, 'MISSING_JOB_DESCRIPTION');
    }

    let modelToAnalyze = structuredResume;

    // Backwards-compatible support for raw resumeLines payload
    if (!modelToAnalyze && Array.isArray(resumeLines) && resumeLines.length > 0) {
      modelToAnalyze = {
        name: 'Candidate',
        sections: [
          {
            id: 'sec-1',
            title: 'CONTENT',
            lines: resumeLines
          }
        ]
      };
    }

    if (!modelToAnalyze || !Array.isArray(modelToAnalyze.sections) || modelToAnalyze.sections.length === 0) {
      throw new AppError('Parsed resume structure is required for analysis.', 400, 'MISSING_RESUME_STRUCTURE');
    }

    const analysisResult = await AiRouter.analyze({
      structuredResume: modelToAnalyze,
      jobDescription: jobDescription.trim(),
      preferredProvider
    });

    // Strictly ensure no secrets or API keys are ever returned to client
    res.json({
      success: true,
      providerUsed: analysisResult.provider,
      data: {
        matchScore: analysisResult.matchScore,
        verdict: analysisResult.verdict,
        verdictDescription: analysisResult.verdictDescription,
        matchedKeywords: analysisResult.matchedKeywords,
        missingKeywords: analysisResult.missingKeywords,
        recommendations: analysisResult.recommendations,
        rejectedRecommendations: analysisResult.rejectedRecommendations || []
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Returns available provider status (booleans only - no keys!)
 */
export const getProviderStatus = (req, res) => {
  const providers = AiRouter.getAvailableProviders();
  res.json({
    success: true,
    providers: {
      gemini: providers.gemini,
      openRouter: providers.openRouter
    }
  });
};

