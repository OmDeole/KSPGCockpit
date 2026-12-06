import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../lib/logger';

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.header('x-request-id')?.trim();
  const requestId = incomingId || `req-${crypto.randomUUID().slice(0, 12)}`;
  const startNs = process.hrtime.bigint();

  res.setHeader('X-Request-Id', requestId);
  (req as Request & { requestId?: string }).requestId = requestId;

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
    const meta = {
      requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      userId: req.user?.id ?? null,
      role: req.user?.role ?? null,
    };

    if (res.statusCode >= 500) {
      logger.error('http.request', meta);
    } else if (res.statusCode >= 400) {
      logger.warn('http.request', meta);
    } else {
      logger.info('http.request', meta);
    }
  });

  next();
}
