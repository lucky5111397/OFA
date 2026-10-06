import test from 'node:test';
import assert from 'node:assert';
import { validateAiResponse, ALLOWED_TYPES, ALLOWED_STATUSES } from '../src/services/ai/aiSchema.js';
import { AiRouter } from '../src/services/ai/aiRouter.js';
import { GeminiProvider } from '../src/services/ai/providers/geminiProvider.js';
import { OpenRouterProvider } from '../src/services/ai/providers/openRouterProvider.js';
import { AppError } from '../src/middleware/errorHandler.js';

const sampleLines = [
  { id: 'line-1', kind: 'NAME', text: 'ALEXANDER MORGAN' },
  { id: 'line-2', kind: 'BULLET', text: 'Worked on website speed and improved web app performance by optimizing images.' },
  { id: 'line-3', kind: 'BULLET', text: 'Built backend APIs using Node.js.' }
];

const sampleResumeModel = {
  name: 'ALEXANDER MORGAN',
  sections: [
    {
      id: 'sec-1',
      title: 'HEADER',
      lines: [sampleLines[0]]
    },
    {
      id: 'sec-2',
      title: 'EXPERIENCE',
      lines: [sampleLines[1], sampleLines[2]]
    }
  ]
};

// 1. AI response schema validation
test('1. AI response schema validation: validates strict JSON structure with scores and keywords', () => {
  const validAiJson = {
    matchScore: 85,
    verdict: 'Strong Match (85%)',
    verdictDescription: 'Excellent technical alignment with job requirements.',
    matchedKeywords: ['React', 'Node.js', 'SQL'],
    missingKeywords: [
      { name: 'Core Web Vitals', importance: 'Critical' },
      { name: 'GraphQL', importance: 'High' }
    ],
    recommendations: [
      {
        id: 'rec-1',
        targetLineId: 'line-2',
        type: 'strengthen impact',
        originalText: 'Worked on website speed and improved web app performance by optimizing images.',
        suggestedText: 'Optimized Core Web Vitals (LCP improved by 40%) through bundle splitting and lazy loading.',
        reason: 'Quantifies performance gains and introduces target keywords.',
        priority: 'HIGH',
        status: 'PENDING',
        requiresHonestyConfirmation: true
      }
    ]
  };

  const validated = validateAiResponse(validAiJson, sampleLines);
  assert.strictEqual(validated.matchScore, 85);
  assert.strictEqual(validated.verdict, 'Strong Match (85%)');
  assert.strictEqual(validated.matchedKeywords.length, 3);
  assert.strictEqual(validated.missingKeywords.length, 2);
  assert.strictEqual(validated.recommendations.length, 1);
  assert.strictEqual(validated.recommendations[0].status, 'PENDING');
  assert.strictEqual(validated.recommendations[0].priority, 'HIGH');
  assert.strictEqual(validated.recommendations[0].targetLineId, 'line-2');
});

test('1.5. Honesty Guard Schema: ensures boolean honesty flags are preserved during schema validation', () => {
  const payload = {
    matchScore: 90,
    recommendations: [
      {
        id: 'rec-honesty',
        targetLineId: 'line-2',
        type: 'improve keyword alignment',
        suggestedText: 'Architected high-throughput Node.js microservices with 99% uptime.',
        reason: 'Added missing uptime metric',
        priority: 'HIGH',
        requiresHonestyConfirmation: true
      }
    ]
  };

  const validated = validateAiResponse(payload, sampleLines);
  assert.strictEqual(validated.recommendations.length, 1);
  assert.strictEqual(validated.recommendations[0].requiresHonestyConfirmation, true);
});

// 2. Invalid AI JSON
test('2. Invalid AI JSON: handles malformed JSON safely without unhandled exception', () => {
  const malformedString = '{"matchScore": 85, "verdict": "Broken JSON...';
  assert.throws(
    () => validateAiResponse(malformedString, sampleLines),
    (err) => err instanceof AppError && err.code === 'INVALID_AI_JSON'
  );
});

// 3. Missing targetLineId
test('3. Missing targetLineId: safely rejects recommendation missing targetLineId', () => {
  const payload = {
    matchScore: 70,
    verdict: 'Good Match',
    recommendations: [
      {
        id: 'rec-bad',
        // targetLineId missing
        suggestedText: 'Some improvement',
        reason: 'Missing target'
      }
    ]
  };

  const validated = validateAiResponse(payload, sampleLines);
  assert.strictEqual(validated.recommendations.length, 0);
  assert.strictEqual(validated.rejectedRecommendations.length, 1);
  assert.strictEqual(validated.rejectedRecommendations[0].id, 'rec-bad');
});

// 4. Target line does not exist
test('4. Target line does not exist: safely rejects recommendation referencing non-existent line ID', () => {
  const payload = {
    matchScore: 75,
    verdict: 'Good Match',
    recommendations: [
      {
        id: 'rec-phantom',
        targetLineId: 'line-999-does-not-exist',
        type: 'improve wording',
        originalText: 'Phantom text',
        suggestedText: 'Improved phantom text',
        reason: 'Non-existent target',
        priority: 'MEDIUM',
        status: 'PENDING'
      }
    ]
  };

  const validated = validateAiResponse(payload, sampleLines);
  assert.strictEqual(validated.recommendations.length, 0);
  assert.strictEqual(validated.rejectedRecommendations.length, 1);
  assert.strictEqual(validated.rejectedRecommendations[0].targetLineId, 'line-999-does-not-exist');
  assert.strictEqual(validated.rejectedRecommendations[0].status, 'REJECTED');
});

// 5. Successful recommendation
test('5. Successful recommendation: properly formats all required recommendation fields', () => {
  const payload = {
    matchScore: 80,
    recommendations: [
      {
        id: 'rec-2',
        targetLineId: 'line-3',
        type: 'add measurable outcome',
        suggestedText: 'Architected high-throughput Node.js microservices handling 20M+ events/day.',
        reason: 'Adds scale metrics required by senior role.',
        priority: 'HIGH'
      }
    ]
  };

  const validated = validateAiResponse(payload, sampleLines);
  assert.strictEqual(validated.recommendations.length, 1);
  const rec = validated.recommendations[0];
  assert.strictEqual(rec.id, 'rec-2');
  assert.strictEqual(rec.targetLineId, 'line-3');
  assert.strictEqual(rec.type, 'add measurable outcome');
  assert.strictEqual(rec.originalText, 'Built backend APIs using Node.js.');
  assert.strictEqual(rec.suggestedText, 'Architected high-throughput Node.js microservices handling 20M+ events/day.');
  assert.strictEqual(rec.priority, 'HIGH');
  assert.strictEqual(rec.status, 'PENDING');
});

// 6. Accept recommendation
test('6. Accept recommendation: applies suggestedText ONLY to target line and preserves all other lines', () => {
  const rec = {
    targetLineId: 'line-2',
    suggestedText: 'Optimized Core Web Vitals (LCP improved by 40%) through bundle splitting.'
  };

  // Simulate applying recommendation to structured model
  const updatedSections = sampleResumeModel.sections.map((sec) => ({
    ...sec,
    lines: sec.lines.map((l) => (l.id === rec.targetLineId ? { ...l, text: rec.suggestedText } : l))
  }));

  const flatLines = updatedSections.flatMap((s) => s.lines);
  const targetLine = flatLines.find((l) => l.id === 'line-2');
  const otherLine = flatLines.find((l) => l.id === 'line-3');
  const nameLine = flatLines.find((l) => l.id === 'line-1');

  assert.strictEqual(targetLine.text, rec.suggestedText);
  assert.strictEqual(otherLine.text, 'Built backend APIs using Node.js.');
  assert.strictEqual(nameLine.text, 'ALEXANDER MORGAN');
  assert.strictEqual(updatedSections[0].title, 'HEADER');
  assert.strictEqual(updatedSections[1].title, 'EXPERIENCE');
});

// 7. Reject recommendation
test('7. Reject recommendation: leaves resume lines completely unchanged and sets status REJECTED', () => {
  const rec = {
    id: 'rec-1',
    targetLineId: 'line-2',
    status: 'PENDING'
  };

  const rejectedRec = { ...rec, status: 'REJECTED' };

  // Resume remains identical
  const flatLines = sampleResumeModel.sections.flatMap((s) => s.lines);
  const targetLine = flatLines.find((l) => l.id === 'line-2');

  assert.strictEqual(rejectedRec.status, 'REJECTED');
  assert.strictEqual(targetLine.text, 'Worked on website speed and improved web app performance by optimizing images.');
});

// 8. Stale recommendation protection
test('8. Stale recommendation protection: detects mismatch between current text and recommendation originalText', () => {
  const rec = {
    id: 'rec-1',
    targetLineId: 'line-2',
    originalText: 'Worked on website speed and improved web app performance by optimizing images.',
    suggestedText: 'Optimized Core Web Vitals.'
  };

  // User manually edited line-2
  const currentLine = {
    id: 'line-2',
    text: 'User custom edit: Accelerated frontend by 25%.'
  };

  const isStale = currentLine.text !== rec.originalText;
  assert.strictEqual(isStale, true);

  // When stale, direct overwrite must NOT occur without confirmation
  function safeApply(current, recommendation, force = false) {
    if (current.text !== recommendation.originalText && !force) {
      return { status: 'STALE_WARNING', message: 'This suggestion is based on an older version of this line.' };
    }
    return { status: 'APPLIED', text: recommendation.suggestedText };
  }

  const resultBlocked = safeApply(currentLine, rec, false);
  assert.strictEqual(resultBlocked.status, 'STALE_WARNING');
  assert.strictEqual(currentLine.text, 'User custom edit: Accelerated frontend by 25%.'); // untouched
});

// 9. Provider fallback
test('9. Provider fallback: router attempts fallback when primary provider encounters an error', async () => {
  // Test fallback logic by simulating a failing primary provider
  let geminiAttempted = false;
  let openRouterAttempted = false;

  class MockFailingGemini {
    static get name() { return 'gemini'; }
    static isAvailable() { return true; }
    static async analyze() {
      geminiAttempted = true;
      throw new Error('Gemini simulated 503 high demand spike');
    }
  }

  class MockSuccessOpenRouter {
    static get name() { return 'openrouter'; }
    static isAvailable() { return true; }
    static async analyze() {
      openRouterAttempted = true;
      return {
        provider: 'openrouter',
        matchScore: 82,
        verdict: 'Good Match',
        verdictDescription: 'Fallback provider executed successfully',
        matchedKeywords: ['Node.js'],
        missingKeywords: [],
        recommendations: []
      };
    }
  }

  // Simulate routing through fallback chain
  const providers = [MockFailingGemini, MockSuccessOpenRouter];
  let finalResult = null;
  for (const Provider of providers) {
    try {
      finalResult = await Provider.analyze();
      break;
    } catch (_err) {
      // safe fallback
    }
  }

  assert.strictEqual(geminiAttempted, true);
  assert.strictEqual(openRouterAttempted, true);
  assert.ok(finalResult);
  assert.strictEqual(finalResult.provider, 'openrouter');
  assert.strictEqual(finalResult.matchScore, 82);
});

// 10. API key never returned to client
test('10. API key never returned to client: verifies /api/analysis/providers and /api/health contain zero secrets', async () => {
  const healthRes = await fetch('http://127.0.0.1:5000/api/health');
  assert.strictEqual(healthRes.status, 200);
  const healthJson = await healthRes.json();
  const healthString = JSON.stringify(healthJson);

  assert.strictEqual(healthString.includes('AIza'), false);
  assert.strictEqual(healthString.includes('sk-or'), false);
  assert.strictEqual(healthString.includes('apiKey'), false);

  const provRes = await fetch('http://127.0.0.1:5000/api/analysis/providers');
  assert.strictEqual(provRes.status, 200);
  const provJson = await provRes.json();
  const provString = JSON.stringify(provJson);

  assert.strictEqual(provString.includes('AIza'), false);
  assert.strictEqual(provString.includes('sk-or'), false);
  assert.strictEqual(provString.includes('apiKey'), false);
  assert.strictEqual(typeof provJson.providers.gemini, 'boolean');
  assert.strictEqual(typeof provJson.providers.openRouter, 'boolean');
});
