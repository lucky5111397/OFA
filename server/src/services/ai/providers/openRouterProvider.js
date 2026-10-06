import { config } from '../../../config/index.js';
import { buildAnalysisPrompt } from '../promptBuilder.js';
import { validateAiResponse } from '../aiSchema.js';

export class OpenRouterProvider {
  static get name() {
    return 'openrouter';
  }

  static isAvailable() {
    return Boolean(config.providers?.openRouter?.hasKey);
  }

  /**
   * Analyzes resume using OpenRouter API.
   * Never leaks API key in logs, URLs or responses.
   */
  static async analyze({ structuredResume, jobDescription, validLines }) {
    const apiKey = config.providers.openRouter.apiKey;
    if (!apiKey) {
      throw new Error('OpenRouter API key is not configured.');
    }

    const { systemInstruction, userPrompt } = buildAnalysisPrompt({
      structuredResume,
      jobDescription
    });

    const candidateModels = [
      'nvidia/nemotron-3.5-lightning:free',
      'qwen/qwen3.8-27b:free',
      'liquid/lfm-2.5-2.6b:free'
    ];

    let lastError = null;

    for (const model of candidateModels) {
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': 'https://github.com/ofa-resume',
            'X-Title': 'OFA Resume Optimizer'
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemInstruction },
              { role: 'user', content: userPrompt }
            ],
            max_tokens: 2500,
            temperature: 0.2
          }),
          signal: AbortSignal.timeout(25000)
        });

        if (!response.ok) {
          const errStatus = response.status;
          const errBody = await response.text().catch(() => '');
          lastError = new Error(`OpenRouter API error (${errStatus}) on model ${model}: ${errBody.slice(0, 100)}`);
          continue;
        }

        const data = await response.json();
        const rawText = data.choices?.[0]?.message?.content;

        if (!rawText || typeof rawText !== 'string') {
          lastError = new Error(`OpenRouter model ${model} returned empty response.`);
          continue;
        }

        // Clean any markdown wrapper or thinking blocks if present
        let cleanedText = rawText.trim();
        // Strip think tags if model output reasoning
        if (cleanedText.includes('</think>')) {
          cleanedText = cleanedText.split('</think>').pop().trim();
        }
        if (cleanedText.startsWith('```json')) {
          cleanedText = cleanedText.slice(7);
        } else if (cleanedText.startsWith('```')) {
          cleanedText = cleanedText.slice(3);
        }
        if (cleanedText.endsWith('```')) {
          cleanedText = cleanedText.slice(0, -3);
        }
        cleanedText = cleanedText.trim();

        // Find JSON bounds if extra prose surrounds JSON
        const firstBrace = cleanedText.indexOf('{');
        const lastBrace = cleanedText.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          cleanedText = cleanedText.substring(firstBrace, lastBrace + 1);
        }

        const validatedResult = validateAiResponse(cleanedText, validLines);
        return {
          provider: 'openrouter',
          model,
          ...validatedResult
        };
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error('All OpenRouter candidate models failed to generate valid analysis.');
  }
}
