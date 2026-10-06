import { config } from '../config/index.js';

export const getHealth = (_req, res) => {
  res.json({
    status: 'ok',
    app: 'OFA (Optimize For ATS)',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    providers: {
      geminiConfigured: config.providers.gemini.hasKey,
      openRouterConfigured: config.providers.openRouter.hasKey,
      localFallbackAvailable: true
    }
  });
};

