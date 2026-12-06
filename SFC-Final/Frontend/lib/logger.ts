import { config } from './config';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_RANK: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEY_REGEX = /password|token|secret|authorization|cookie/i;

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(meta)) {
    if (SENSITIVE_KEY_REGEX.test(key)) {
      clean[key] = '[REDACTED]';
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      clean[key] = sanitizeMeta(val as Record<string, unknown>);
    } else {
      clean[key] = val;
    }
  }
  return clean;
}

function emitLog(level: LogLevel, event: string, meta?: Record<string, unknown>) {
  const minRank = LEVEL_RANK[config.LOG_LEVEL] ?? LEVEL_RANK.info;
  if (LEVEL_RANK[level] < minRank) return;
  const isNodeTestRunner =
    config.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT);
  if (isNodeTestRunner && level !== 'error') return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'sfc-5s',
    event,
    ...(meta ? sanitizeMeta(meta) : {}),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  debug: (event: string, meta?: Record<string, unknown>) => emitLog('debug', event, meta),
  info: (event: string, meta?: Record<string, unknown>) => emitLog('info', event, meta),
  warn: (event: string, meta?: Record<string, unknown>) => emitLog('warn', event, meta),
  error: (event: string, meta?: Record<string, unknown>) => emitLog('error', event, meta),
};
