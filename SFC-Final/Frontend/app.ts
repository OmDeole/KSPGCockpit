import express from 'express';
import http from 'http';
import cookieParser from 'cookie-parser';
import { config } from './lib/config';
import apiRouter from './routes';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestLogger);

  // Reverse proxy /api/redflags to Django backend BEFORE body parsing
  const djangoTarget = new URL(config.DJANGO_URL);
  app.use('/api/redflags', (req, res) => {
    const options: http.RequestOptions = {
      hostname: djangoTarget.hostname,
      port: djangoTarget.port || (djangoTarget.protocol === 'https:' ? 443 : 80),
      path: req.originalUrl,
      method: req.method,
      headers: {
        ...req.headers,
        host: djangoTarget.host,
      },
    };

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('Django proxy error:', err.message);
      if (!res.headersSent) {
        res.status(502).json({
          success: false,
          code: 'BAD_GATEWAY',
          error: 'Bad Gateway: Could not reach Django Red Flag backend service.',
          details: err.message,
        });
      }
    });

    req.pipe(proxyReq);
  });

  app.use(cookieParser());
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Serve persisted photo assets from disk with nosniff header
  app.use(
    '/uploads',
    express.static(config.uploadDirAbs, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // Mount validated, role-checked API router
  app.use('/api', apiRouter);

  // Centralized error handler for API errors
  app.use('/api', errorHandler);

  return app;
}
