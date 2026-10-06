import { config } from '../../../config/index.js';
import { buildAnalysisPrompt } from '../promptBuilder.js';
import { validateAiResponse } from '../aiSchema.js';

export class GeminiProvider {
  static get name() {
    return 'gemini';
  }

  static isAvailable() {
    return Boolean(config.providers?.gemini?.hasKey);
  }

  static availableModelsCache = null;

  static async getAvailableModels(apiKey) {
    if (this.availableModelsCache) return this.availableModelsCache;
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models`, {
        headers: {
          'x-goog-api-key': apiKey
        }
      });
      if (response.ok) {
        const data = await response.json();
        this.availableModelsCache = data.models
          .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
          .map(m => m.name.replace('models/', ''));
        return this.availableModelsCache;
      }
    } catch (err) {
      // safe fallback if listing fails
    }
    return null;
  }

  /**
   * Analyzes resume using Google Gemini API.
   * Never leaks API key in logs, URLs or responses.
   */
  static async analyze({ structuredResume, jobDescription, validLines }) {
    const apiKey = config.providers.gemini.apiKey;
    if (!apiKey) {
      throw new Error('Gemini API key is not configured.');
    }

    const { systemInstruction, userPrompt } = buildAnalysisPrompt({
      structuredResume,
      jobDescription
    });

    let candidateModels = [
      'gemini-3.8-flash',
      'gemini-3.7-flash',
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3.1-flash-lite'
    ];

    const available = await this.getAvailableModels(apiKey);
    if (available) {
      candidateModels = candidateModels.filter(m => available.includes(m));
    }
    if (candidateModels.length === 0) {
      throw new Error('No supported Gemini candidate models are available for this API key.');
    }

    let lastError = null;

    for (const model of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

        const requestBody = {
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstruction}\n\n${userPrompt}` }]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2
          }
        };

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify(requestBody),
          signal: AbortSignal.timeout(25000)
        });

        if (!response.ok) {
          const errStatus = response.status;
          const errBody = await response.text().catch(() => '');
          // Do not log API key
          lastError = new Error(`Gemini API error (${errStatus}) on model ${model}: ${errBody.slice(0, 100)}`);
          continue; // Try next candidate model
        }

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!rawText || typeof rawText !== 'string') {
          lastError = new Error(`Gemini model ${model} returned empty response.`);
          continue;
        }

        // Clean any markdown wrapper if present
        let cleanedText = rawText.trim();
        if (cleanedText.startsWith('```json')) {
          cleanedText = cleanedText.slice(7);
        } else if (cleanedText.startsWith('```')) {
          cleanedText = cleanedText.slice(3);
        }
        if (cleanedText.endsWith('```')) {
          cleanedText = cleanedText.slice(0, -3);
        }
        cleanedText = cleanedText.trim();

        const validatedResult = validateAiResponse(cleanedText, validLines);
        return {
          provider: 'gemini',
          model,
          ...validatedResult
        };
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error('All Gemini candidate models failed to generate valid analysis.');
  }
}
