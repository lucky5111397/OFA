import { GeminiProvider } from './providers/geminiProvider.js';
import { OpenRouterProvider } from './providers/openRouterProvider.js';
import { AppError } from '../../middleware/errorHandler.js';

/**
 * Server-Side AI Router
 * Manages clean provider abstraction: Gemini -> OpenRouter.
 * Securely handles provider fallbacks without leaking keys to client or logs.
 */
export class AiRouter {
  static getAvailableProviders() {
    return {
      gemini: GeminiProvider.isAvailable(),
      openRouter: OpenRouterProvider.isAvailable()
    };
  }

  /**
   * Dispatches analysis request to configured providers with automatic safe fallback.
   * 
   * @param {object} params
   * @param {object} params.structuredResume - The structured resume model
   * @param {string} params.jobDescription - Target job description text
   * @param {string} [params.preferredProvider] - 'gemini' | 'openrouter'
   * @returns {Promise<object>} Validated ATS analysis output
   */
  static async analyze({ structuredResume, jobDescription, preferredProvider = 'gemini' }) {
    if (!structuredResume || !Array.isArray(structuredResume.sections) || structuredResume.sections.length === 0) {
      throw new AppError('Valid structured resume is required for analysis.', 400, 'INVALID_RESUME_MODEL');
    }

    if (!jobDescription || typeof jobDescription !== 'string' || !jobDescription.trim()) {
      throw new AppError('Job description is required for ATS analysis.', 400, 'MISSING_JOB_DESCRIPTION');
    }

    // Flatten all lines across sections to validate target line IDs
    const validLines = structuredResume.sections.flatMap((s) => s.lines || []);
    if (validLines.length === 0) {
      throw new AppError('No lines found in the resume model.', 400, 'EMPTY_RESUME_LINES');
    }

    const providers = [];
    if (preferredProvider === 'openrouter') {
      if (OpenRouterProvider.isAvailable()) providers.push(OpenRouterProvider);
      if (GeminiProvider.isAvailable()) providers.push(GeminiProvider);
    } else {
      if (GeminiProvider.isAvailable()) providers.push(GeminiProvider);
      if (OpenRouterProvider.isAvailable()) providers.push(OpenRouterProvider);
    }

    if (providers.length === 0) {
      throw new AppError(
        'No AI providers configured on the server. Please check server environment configuration.',
        503,
        'NO_AI_PROVIDERS_CONFIGURED'
      );
    }

    const errors = [];

    for (const Provider of providers) {
      try {
        const result = await Provider.analyze({
          structuredResume,
          jobDescription,
          validLines
        });

        return result;
      } catch (err) {
        // Collect safe error without leaking API keys
        errors.push({
          provider: Provider.name,
          message: err.message
        });
      }
    }

    // Both providers failed
    const errorSummary = errors.map((e) => `${e.provider}: ${e.message}`).join('; ');
    throw new AppError(
      `AI analysis failed across available providers (${errorSummary}).`,
      502,
      'AI_ANALYSIS_FAILED'
    );
  }
}
