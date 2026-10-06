import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import apiRoutes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { rateLimiter } from './middleware/rateLimiter.js';

const app = express();
app.disable('x-powered-by');

// Trust Proxy Configuration
// Only trust proxy if explicitly configured (e.g., when behind Nginx, AWS ALB, Cloudflare).
if (process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

// Native Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  // Simple CSP, mostly for APIs
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  next();
});

// Middleware
app.use(cors({
  origin: config.corsOrigin,
  credentials: true
}));

// Global Rate Limiting
app.use(rateLimiter({ windowMs: 15 * 60 * 1000, max: 200 }));


app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health / API Routes
app.use('/api', apiRoutes);

// Root placeholder response
app.get('/', (_req, res) => {
  res.json({
    name: 'OFA (Optimize For ATS) API',
    status: 'running',
    docs: '/api/health'
  });
});

// 404 handler for undefined routes
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    errorId: 'NOT_FOUND'
  });
});

// Centralized safe error handler
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`[OFA Server] Listening on http://localhost:${config.port} in ${config.nodeEnv} mode`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[OFA Server] Port ${config.port} is already in use. Stop the existing server or configure a different PORT.`);
  } else {
    console.error('[OFA Server] Failed to start:', error.message);
  }
  process.exitCode = 1;
});

// Graceful Shutdown Implementation
const shutdown = (signal) => {
  console.log(`\n[OFA Server] Received ${signal}. Starting graceful shutdown...`);
  
  // Stop accepting new connections
  server.close(() => {
    console.log('[OFA Server] Closed all remaining connections. Shutting down gracefully.');
    process.exit(0);
  });

  // Bounded timeout (e.g., 10 seconds)
  setTimeout(() => {
    console.error('[OFA Server] Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export default server;
