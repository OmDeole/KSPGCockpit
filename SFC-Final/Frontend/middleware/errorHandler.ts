import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';
import { sendError } from '../lib/response';
import { formatZodIssues } from './validate';

export function notFoundHandler(req: Request, res: Response): void {
  sendError(
    res,
    404,
    'NOT_FOUND',
    `Route not found: ${req.method} ${req.originalUrl}`
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Validation failed',
      formatZodIssues(err)
    );
    return;
  }

  if (err instanceof multer.MulterError) {
    const statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const code =
      err.code === 'LIMIT_FILE_SIZE' ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST';
    sendError(res, statusCode, code, err.message);
    return;
  }

  if (err instanceof SyntaxError && 'status' in err) {
    sendError(res, 400, 'BAD_REQUEST', 'Malformed JSON payload');
    return;
  }

  // PostgreSQL error codes (Drizzle wraps pg DatabaseError in err.cause)
  const rawErr = err as {
    code?: string;
    detail?: string;
    constraint?: string;
    message?: string;
    cause?: { code?: string; detail?: string; constraint?: string; message?: string };
  };
  const pgErr = rawErr?.cause?.code ? rawErr.cause : rawErr;

  if (pgErr?.code === '23505') {
    sendError(res, 409, 'CONFLICT', 'A record with this unique identifier already exists', {
      constraint: pgErr.constraint,
      detail: pgErr.detail,
    });
    return;
  }
  if (pgErr?.code === '23503') {
    sendError(res, 400, 'BAD_REQUEST', 'Referenced master record does not exist', {
      constraint: pgErr.constraint,
      detail: pgErr.detail,
    });
    return;
  }
  if (pgErr?.code === '23514') {
    sendError(res, 400, 'VALIDATION_ERROR', 'Database constraint violation', {
      constraint: pgErr.constraint,
      detail: pgErr.detail,
    });
    return;
  }

  console.error('[API Error]', err);
  sendError(
    res,
    500,
    'INTERNAL_ERROR',
    process.env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred'
      : rawErr?.message || 'Internal server error'
  );
}
