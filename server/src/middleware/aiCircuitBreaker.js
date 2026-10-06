import { AppError } from './errorHandler.js';

// Global AI Cost Circuit Breaker
// Protects the single-instance server from running up massive bills if under distributed attack.
const MAX_CALLS = parseInt(process.env.AI_GLOBAL_MAX_CALLS_PER_WINDOW || '1000', 10);
const WINDOW_MS = parseInt(process.env.AI_GLOBAL_WINDOW_MS || `${15 * 60 * 1000}`, 10); // 15 mins default

let globalCalls = 0;
let windowResetTime = Date.now() + WINDOW_MS;

export const aiCircuitBreaker = (req, res, next) => {
  const now = Date.now();
  
  if (now > windowResetTime) {
    globalCalls = 0;
    windowResetTime = now + WINDOW_MS;
  }

  if (globalCalls >= MAX_CALLS) {
    console.warn(`[CIRCUIT BREAKER] Global AI call limit reached (${MAX_CALLS} per ${WINDOW_MS}ms). Rejecting request.`);
    return next(new AppError('Service is currently experiencing exceptionally high load. Please try again later.', 503, 'GLOBAL_QUOTA_EXCEEDED'));
  }

  // We increment before the call happens.
  // We don't decrement on failure because even failures might consume provider quota (e.g., tokens processed before failure),
  // and we want to aggressively protect the budget.
  globalCalls++;
  
  next();
};

