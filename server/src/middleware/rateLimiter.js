// Simple in-memory sliding window rate limiter
// Note: This is acceptable for a single-instance application (which OFA currently is).
export const rateLimiter = (options = {}) => {
  const rateLimitCache = new Map();
  const windowMs = options.windowMs || 15 * 60 * 1000; // 15 mins default
  const max = options.max || 100; // 100 requests per window default
  const message = options.message || 'Too many requests from this IP, please try again later.';

  // Periodic cleanup of stale entries to prevent memory leak
  setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of rateLimitCache.entries()) {
      if (now > record.resetTime) {
        rateLimitCache.delete(ip);
      }
    }
  }, 60000).unref();

  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    let record = rateLimitCache.get(ip);
    
    if (!record) {
      record = { count: 1, resetTime: now + windowMs };
      rateLimitCache.set(ip, record);
    } else {
      if (now > record.resetTime) {
        // Reset window
        record.count = 1;
        record.resetTime = now + windowMs;
      } else {
        record.count++;
      }
    }
    
    // Set headers
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - record.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetTime / 1000));

    if (record.count > max) {
      return res.status(429).json({
        success: false,
        message: message,
        errorId: 'RATE_LIMIT_EXCEEDED'
      });
    }
    
    next();
  };
};

