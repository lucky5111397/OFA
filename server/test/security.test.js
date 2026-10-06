import { test, describe } from 'node:test';
import assert from 'node:assert';
import { sanitizeUrl } from '../src/services/sanitizeUrl.js';
import { rateLimiter } from '../src/middleware/rateLimiter.js';

describe('Security Hardening Tests', () => {

  test('URL Sanitizer blocks javascript: and data: URIs', () => {
    assert.strictEqual(sanitizeUrl('javascript:alert(1)'), '#');
    assert.strictEqual(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '#');
    assert.strictEqual(sanitizeUrl('vbscript:msgbox("hello")'), '#');
  });

  test('URL Sanitizer allows valid http/https/mailto/tel URIs', () => {
    assert.strictEqual(sanitizeUrl('https://github.com/user'), 'https://github.com/user');
    assert.strictEqual(sanitizeUrl('http://example.com'), 'http://example.com/');
    assert.strictEqual(sanitizeUrl('mailto:user@example.com'), 'mailto:user@example.com');
    assert.strictEqual(sanitizeUrl('tel:+1234567890'), 'tel:+1234567890');
  });

  test('Global Rate Limiter sets headers correctly', () => {
    const middleware = rateLimiter({ windowMs: 1000, max: 2 });
    let req = { ip: '127.0.0.1' };
    let headers = {};
    let status = 200;
    let res = {
      setHeader: (k, v) => { headers[k.toLowerCase()] = v; },
      status: (s) => { status = s; return res; },
      json: () => {}
    };
    
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    // 1st request
    middleware(req, res, next);
    assert.strictEqual(nextCalled, true);
    assert.strictEqual(headers['x-ratelimit-limit'], 2);
    assert.strictEqual(headers['x-ratelimit-remaining'], 1);

    // 2nd request
    nextCalled = false;
    middleware(req, res, next);
    assert.strictEqual(nextCalled, true);
    assert.strictEqual(headers['x-ratelimit-remaining'], 0);

    // 3rd request (should be blocked)
    nextCalled = false;
    middleware(req, res, next);
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(status, 429);
  });
});
