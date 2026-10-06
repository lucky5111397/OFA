import test from 'node:test';
import assert from 'node:assert';

test('Server configuration loads defaults properly', async () => {
  const { config } = await import('../src/config/index.js');
  assert.strictEqual(typeof config.port, 'number');
  assert.strictEqual(typeof config.providers.gemini.hasKey, 'boolean');
  assert.strictEqual(typeof config.providers.openRouter.hasKey, 'boolean');
});

test('Error handler formats safe error output without stack trace leakage', async () => {
  const { errorHandler, AppError } = await import('../src/middleware/errorHandler.js');
  const err = new AppError('Safe validation failure', 400, 'TEST_ERROR', true);
  
  let capturedStatus = null;
  let capturedJson = null;

  const mockRes = {
    status(s) {
      capturedStatus = s;
      return this;
    },
    json(j) {
      capturedJson = j;
      return this;
    }
  };

  const mockReq = { path: '/test', method: 'GET' };

  errorHandler(err, mockReq, mockRes, () => {});

  assert.strictEqual(capturedStatus, 400);
  assert.strictEqual(capturedJson.success, false);
  assert.strictEqual(capturedJson.message, 'Safe validation failure');
  assert.strictEqual(capturedJson.errorId, 'TEST_ERROR');
  // Ensure stack traces or internals are NOT present in client response
  assert.strictEqual(capturedJson.stack, undefined);
});
