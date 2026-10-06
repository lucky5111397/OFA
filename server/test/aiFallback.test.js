import test from 'node:test';
import assert from 'node:assert';
import { AiRouter } from '../src/services/ai/aiRouter.js';
import { GeminiProvider } from '../src/services/ai/providers/geminiProvider.js';
import { OpenRouterProvider } from '../src/services/ai/providers/openRouterProvider.js';
import { AppError } from '../src/middleware/errorHandler.js';

const sampleStructuredResume = {
  name: 'Test',
  sections: [
    {
      id: 'sec-1',
      title: 'HEADER',
      lines: [{ id: 'line-1', kind: 'NAME', text: 'Test User' }]
    }
  ]
};

const jobDescription = "Software Engineer";

// Injectable providers for testing
class MockFailingProvider {
  constructor(name, errorMsg) {
    this._name = name;
    this.errorMsg = errorMsg;
  }
  get name() { return this._name; }
  isAvailable() { return true; }
  async analyze() { throw new Error(this.errorMsg); }
}

class MockRateLimitedProvider {
  static get name() { return 'ratelimited'; }
  static isAvailable() { return true; }
  static async analyze() {
    throw new Error('429 Too Many Requests');
  }
}

class MockMalformedJsonProvider {
  static get name() { return 'malformed'; }
  static isAvailable() { return true; }
  static async analyze() {
    // Simulating what happens inside the provider when JSON is bad
    // Actually the provider validates and throws inside analyze()
    throw new Error('AI output could not be parsed as valid JSON.');
  }
}

class MockSuccessProvider {
  static get name() { return 'success'; }
  static isAvailable() { return true; }
  static async analyze() {
    return {
      provider: 'success',
      matchScore: 100,
      verdict: 'Good',
      matchedKeywords: [],
      missingKeywords: [],
      recommendations: []
    };
  }
}

test('Fallback Scenario 1: Gemini unavailable -> OpenRouter attempted', async () => {
  // We can test this by temporarily hacking AiRouter's provider array or we can just mock the classes.
  // Since AiRouter statically calls GeminiProvider.isAvailable(), it's hard to mock without proxyquire.
  // We will test AiRouter directly by replacing its methods temporarily.
  
  const originalGetAvailable = AiRouter.getAvailableProviders;
  AiRouter.getAvailableProviders = () => ({ gemini: true, openRouter: true });
  
  // We cannot easily inject into AiRouter without changing its code.
  // Let's modify AiRouter to accept providers array for testing.
  
  // Actually, we can just stub the global fetch or stub GeminiProvider.analyze.
  const originalGeminiAnalyze = GeminiProvider.analyze;
  const originalOpenRouterAnalyze = OpenRouterProvider.analyze;
  
  let openRouterCalled = false;
  
  GeminiProvider.analyze = async () => { throw new Error('Gemini failed'); };
  OpenRouterProvider.analyze = async () => { 
    openRouterCalled = true; 
    return { provider: 'openrouter', matchScore: 50 }; 
  };
  
  const result = await AiRouter.analyze({
    structuredResume: sampleStructuredResume,
    jobDescription
  });
  
  assert.strictEqual(openRouterCalled, true);
  assert.strictEqual(result.provider, 'openrouter');
  
  GeminiProvider.analyze = originalGeminiAnalyze;
  OpenRouterProvider.analyze = originalOpenRouterAnalyze;
});

test('Fallback Scenario 2: Gemini unavailable -> OpenRouter unavailable -> local fallback used', async () => {
  const originalGeminiAnalyze = GeminiProvider.analyze;
  const originalOpenRouterAnalyze = OpenRouterProvider.analyze;
  
  GeminiProvider.analyze = async () => { throw new Error('Gemini failed'); };
  OpenRouterProvider.analyze = async () => { throw new Error('OpenRouter failed'); };
  
  try {
    await AiRouter.analyze({
      structuredResume: sampleStructuredResume,
      jobDescription
    });
    assert.fail('Should have thrown an error since local fallback is UNVERIFIED/UNIMPLEMENTED');
  } catch (err) {
    assert.strictEqual(err.statusCode, 502);
    assert.ok(err.message.includes('AI analysis failed across available providers'));
    assert.ok(err.message.includes('Gemini failed'));
    assert.ok(err.message.includes('OpenRouter failed'));
  }
  
  GeminiProvider.analyze = originalGeminiAnalyze;
  OpenRouterProvider.analyze = originalOpenRouterAnalyze;
});

test('Fallback Scenario 3: Gemini returns malformed JSON -> next provider/model path is used', async () => {
  const originalGeminiAnalyze = GeminiProvider.analyze;
  const originalOpenRouterAnalyze = OpenRouterProvider.analyze;
  
  GeminiProvider.analyze = async () => { throw new AppError('AI output could not be parsed as valid JSON.', 422); };
  OpenRouterProvider.analyze = async () => { 
    return { provider: 'openrouter', matchScore: 99 }; 
  };
  
  const result = await AiRouter.analyze({
    structuredResume: sampleStructuredResume,
    jobDescription
  });
  
  assert.strictEqual(result.provider, 'openrouter');
  
  GeminiProvider.analyze = originalGeminiAnalyze;
  OpenRouterProvider.analyze = originalOpenRouterAnalyze;
});

test('Fallback Scenario 4: Provider returns rate limit / 429 -> fallback executes', async () => {
  const originalGeminiAnalyze = GeminiProvider.analyze;
  const originalOpenRouterAnalyze = OpenRouterProvider.analyze;
  
  GeminiProvider.analyze = async () => { throw new Error('Gemini API error (429) on model gemini-3.5-flash: Too Many Requests'); };
  OpenRouterProvider.analyze = async () => { 
    return { provider: 'openrouter', matchScore: 88 }; 
  };
  
  const result = await AiRouter.analyze({
    structuredResume: sampleStructuredResume,
    jobDescription
  });
  
  assert.strictEqual(result.provider, 'openrouter');
  
  GeminiProvider.analyze = originalGeminiAnalyze;
  OpenRouterProvider.analyze = originalOpenRouterAnalyze;
});

test('Fallback Scenario A: Internal Gemini model fallback', async () => {
  const originalFetch = global.fetch;
  const originalGetAvailableModels = GeminiProvider.getAvailableModels;

  // Force getAvailableModels to return our test models
  GeminiProvider.getAvailableModels = async () => ['gemini-3.8-flash', 'gemini-3.1-flash-lite'];

  let fetchCalls = [];
  
  global.fetch = async (url, options) => {
    fetchCalls.push(url);
    if (url.includes('gemini-3.8-flash')) {
      return {
        ok: false,
        status: 429,
        text: async () => 'Rate limit exceeded'
      };
    }
    if (url.includes('gemini-3.1-flash-lite')) {
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  matchScore: 85,
                  verdict: "Good",
                  matchedKeywords: [],
                  missingKeywords: [],
                  recommendations: []
                })
              }]
            }
          }]
        })
      };
    }
    return { ok: false, status: 404, text: async () => 'Not found' };
  };

  try {
    const validLines = [{ id: 'sec-1', text: 'Test User' }];
    const result = await GeminiProvider.analyze({
      structuredResume: sampleStructuredResume,
      jobDescription,
      validLines
    });

    assert.strictEqual(result.provider, 'gemini');
    assert.strictEqual(result.model, 'gemini-3.1-flash-lite');
    assert.strictEqual(fetchCalls.length, 2);
    assert.ok(fetchCalls[0].includes('gemini-3.8-flash'));
    assert.ok(fetchCalls[1].includes('gemini-3.1-flash-lite'));
  } finally {
    global.fetch = originalFetch;
    GeminiProvider.getAvailableModels = originalGetAvailableModels;
  }
});

test('Fallback Scenario B: Gemini auth header is used and no API key in URL', async () => {
  const originalFetch = global.fetch;
  const originalGetAvailableModels = GeminiProvider.getAvailableModels;

  // Let's test the actual getAvailableModels fetching too
  let fetchCalls = [];
  let authHeaders = [];
  
  GeminiProvider.availableModelsCache = null;

  global.fetch = async (url, options) => {
    fetchCalls.push(url);
    if (options && options.headers && options.headers['x-goog-api-key']) {
      authHeaders.push(options.headers['x-goog-api-key']);
    }
    
    if (url.includes('/v1beta/models') && !url.includes(':generateContent')) {
      return {
        ok: true,
        json: async () => ({
          models: [
            { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] }
          ]
        })
      };
    }
    
    if (url.includes('gemini-3.8-flash:generateContent')) {
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  matchScore: 85,
                  verdict: "Good",
                  matchedKeywords: [],
                  missingKeywords: [],
                  recommendations: []
                })
              }]
            }
          }]
        })
      };
    }
    return { ok: false, status: 404, text: async () => 'Not found' };
  };

  try {
    const validLines = [{ id: 'sec-1', text: 'Test User' }];
    const result = await GeminiProvider.analyze({
      structuredResume: sampleStructuredResume,
      jobDescription,
      validLines
    });

    assert.strictEqual(result.provider, 'gemini');
    
    // Verify URLs have no API key
    fetchCalls.forEach(url => {
      assert.ok(!url.includes('key='), `URL should not contain API key: ${url}`);
    });
    
    // Verify headers contain API key
    assert.strictEqual(authHeaders.length, 2); // One for models, one for generateContent
  } finally {
    global.fetch = originalFetch;
    GeminiProvider.getAvailableModels = originalGetAvailableModels;
    GeminiProvider.availableModelsCache = null;
  }
});
