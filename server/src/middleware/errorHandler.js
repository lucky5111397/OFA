/**
 * Centralized Error Handling Middleware
 * Ensures sensitive information, stack traces, and internal API keys are never exposed to the client.
 */
export const errorHandler = (err, req, res, _next) => {
  // Log sanitized details internally for debugging
  console.error('[SERVER ERROR]', {
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
    message: err.message || 'Unexpected server error'
  });

  const statusCode = typeof err.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
    ? err.statusCode
    : 500;

  // Safe client response with user-friendly wording
  const userMessage = err.isUserSafe
    ? err.message
    : (statusCode === 404 ? 'Resource not found.' : 'An error occurred while processing your request. Please try again.');

  res.status(statusCode).json({
    success: false,
    message: userMessage,
    errorId: err.code || 'APP_ERROR'
  });
};

export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', isUserSafe = true) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isUserSafe = isUserSafe;
  }
}

