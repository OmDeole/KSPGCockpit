import type { Response } from 'express';

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: Record<string, unknown>
): Response {
  return res.status(statusCode).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
  });
}

export function sendCreated<T>(
  res: Response,
  data: T,
  meta?: Record<string, unknown>
): Response {
  return sendSuccess(res, data, 201, meta);
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown
): Response {
  return res.status(statusCode).json({
    success: false,
    code,
    error: message,
    ...(details !== undefined ? { details } : {}),
  });
}
