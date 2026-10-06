import { AppError } from '../../middleware/errorHandler.js';

export const ALLOWED_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED'];

export const ALLOWED_PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

export const ALLOWED_TYPES = [
  'improve wording',
  'strengthen impact',
  'add measurable outcome',
  'improve keyword alignment',
  'improve skill relevance',
  'improve clarity',
  'reduce unnecessary wording',
  'improve ATS relevance'
];

/**
 * Validates and sanitizes AI output against strict JSON schema.
 * 
 * @param {object|string} rawInput - Parsed JSON object or raw JSON string
 * @param {Array<{id: string, text: string}>} validLines - Flat list of valid lines in current resume
 * @returns {object} Validated and sanitized analysis response
 */
export function validateAiResponse(rawInput, validLines = []) {
  let parsed;
  if (typeof rawInput === 'string') {
    try {
      parsed = JSON.parse(rawInput);
    } catch (_err) {
      throw new AppError(
        'AI output could not be parsed as valid JSON.',
        422,
        'INVALID_AI_JSON'
      );
    }
  } else if (typeof rawInput === 'object' && rawInput !== null) {
    parsed = rawInput;
  } else {
    throw new AppError(
      'AI response must be a JSON object.',
      422,
      'INVALID_AI_RESPONSE'
    );
  }

  // Validate matchScore (0 - 100)
  let matchScore = parseInt(parsed.matchScore, 10);
  if (Number.isNaN(matchScore) || matchScore < 0 || matchScore > 100) {
    matchScore = 70; // safe fallback score
  }

  // Validate verdict & description
  const verdict = typeof parsed.verdict === 'string' && parsed.verdict.trim().length > 0
    ? parsed.verdict.trim()
    : `ATS Match (${matchScore}%)`;

  const verdictDescription = typeof parsed.verdictDescription === 'string' && parsed.verdictDescription.trim().length > 0
    ? parsed.verdictDescription.trim()
    : 'Resume analyzed against job description qualifications.';

  // Validate matched keywords
  const matchedKeywords = Array.isArray(parsed.matchedKeywords)
    ? parsed.matchedKeywords
        .filter((k) => typeof k === 'string' && k.trim().length > 0)
        .map((k) => k.trim())
    : [];

  // Validate missing keywords
  const missingKeywords = Array.isArray(parsed.missingKeywords)
    ? parsed.missingKeywords
        .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 0)
        .map((item) => ({
          name: item.name.trim(),
          importance: ['Critical', 'High', 'Medium'].includes(item.importance)
            ? item.importance
            : 'Medium'
        }))
    : [];

  // Validate recommendations
  if (!Array.isArray(parsed.recommendations)) {
    throw new AppError(
      'AI response missing recommendations list.',
      422,
      'MISSING_RECOMMENDATIONS'
    );
  }

  const validLineMap = new Map();
  validLines.forEach((l) => {
    if (l && l.id) {
      validLineMap.set(l.id, l);
    }
  });

  const validatedRecommendations = [];
  const rejectedNonExistentRecs = [];

  parsed.recommendations.forEach((rec, index) => {
    if (!rec || typeof rec !== 'object') return;

    const id = rec.id && typeof rec.id === 'string' ? rec.id.trim() : `rec-${index + 1}`;
    const targetLineId = rec.targetLineId && typeof rec.targetLineId === 'string' ? rec.targetLineId.trim() : null;

    if (!targetLineId) {
      // Missing targetLineId is rejected
      rejectedNonExistentRecs.push({
        id,
        targetLineId: null,
        reason: 'Missing targetLineId in AI recommendation.'
      });
      return;
    }

    // Check if target line exists in the resume
    const existingLine = validLineMap.get(targetLineId);
    if (!existingLine) {
      // "If targetLineId does not exist in the current structured resume:
      //  - reject that recommendation
      //  - do not apply it
      //  - report it safely"
      rejectedNonExistentRecs.push({
        id,
        targetLineId,
        type: rec.type || 'improve ATS relevance',
        originalText: rec.originalText || '',
        suggestedText: rec.suggestedText || rec.proposedText || '',
        reason: rec.reason || rec.rationale || 'Target line does not exist in current resume.',
        priority: 'LOW',
        status: 'REJECTED',
        error: `Target line "${targetLineId}" not found in resume.`
      });
      return;
    }

    const type = typeof rec.type === 'string' && rec.type.trim().length > 0
      ? rec.type.trim()
      : 'improve ATS relevance';

    const originalText = existingLine.text; // Ensure exact match with current line text

    const suggestedText = typeof rec.suggestedText === 'string' && rec.suggestedText.trim().length > 0
      ? rec.suggestedText.trim()
      : (typeof rec.proposedText === 'string' && rec.proposedText.trim().length > 0
          ? rec.proposedText.trim()
          : '');

    if (!suggestedText || suggestedText === originalText) {
      // No meaningful suggestion provided
      return;
    }

    const reason = typeof rec.reason === 'string' && rec.reason.trim().length > 0
      ? rec.reason.trim()
      : (typeof rec.rationale === 'string' && rec.rationale.trim().length > 0
          ? rec.rationale.trim()
          : 'Optimized for ATS keyword relevance and impact.');

    let priority = 'MEDIUM';
    if (typeof rec.priority === 'string') {
      const upper = rec.priority.toUpperCase();
      if (ALLOWED_PRIORITIES.includes(upper)) {
        priority = upper;
      }
    } else if (typeof rec.impact === 'string') {
      const upper = rec.impact.toUpperCase();
      if (ALLOWED_PRIORITIES.includes(upper)) {
        priority = upper;
      }
    }

    let status = 'PENDING';
    if (typeof rec.status === 'string') {
      const upper = rec.status.toUpperCase();
      if (ALLOWED_STATUSES.includes(upper)) {
        status = upper;
      }
    }

    validatedRecommendations.push({
      id,
      targetLineId,
      type,
      originalText,
      suggestedText,
      // Provide compatibility aliases for existing UI
      proposedText: suggestedText,
      reason,
      rationale: reason,
      priority,
      impact: priority === 'HIGH' ? 'High' : (priority === 'MEDIUM' ? 'Medium' : 'Low'),
      category: type,
      status,
      requiresHonestyConfirmation: !!rec.requiresHonestyConfirmation
    });
  });

  return {
    matchScore,
    verdict,
    verdictDescription,
    matchedKeywords,
    missingKeywords,
    recommendations: validatedRecommendations,
    rejectedRecommendations: rejectedNonExistentRecs
  };
}
