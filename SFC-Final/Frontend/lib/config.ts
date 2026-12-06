import 'dotenv/config';
import path from 'path';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .default('postgresql://postgres:swaraj2006@localhost:5432/kaizen_db'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('sfc-5s-local-pilot-jwt-secret-key-2026-secure'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  EXPRESS_SERVICE_TOKEN: z.string().default('sfc-bridge-service-token-2026'),
  PHOTO_STORAGE_DRIVER: z.enum(['disk', 's3']).default('disk'),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_UPLOAD_MB: z.coerce.number().min(1).max(25).default(10),
  S3_PUBLIC_BASE_URL: z.string().optional(),
  DJANGO_URL: z.string().url().default('http://127.0.0.1:8000'),
  GEMINI_API_KEY: z.string().optional(),
  APP_URL: z.string().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  BACKUP_DIR: z.string().default('backups'),
  FIVES_NOTIFICATION_WEBHOOK_URL: z.string().trim().optional().default(''),
  FIVES_NOTIFICATION_WEBHOOK_SECRET: z.string().optional().default(''),
  FIVES_SCHEDULER_ENABLED: z.enum(['true', 'false']).optional(),
  FIVES_SCHEDULER_INTERVAL_MS: z.coerce.number().int().min(5000).max(86400000).default(300000),
  FIVES_SOC_AUTO_ESCALATE_DAYS: z.coerce.number().int().min(1).max(90).default(7),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.issues);
  throw new Error('Invalid environment configuration');
}

if (parsed.data.NODE_ENV === 'production') {
  if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
    throw new Error('DATABASE_URL and JWT_SECRET must be explicitly set in production');
  }
}

export const config = {
  ...parsed.data,
  uploadDirAbs: path.isAbsolute(parsed.data.UPLOAD_DIR)
    ? parsed.data.UPLOAD_DIR
    : path.resolve(process.cwd(), parsed.data.UPLOAD_DIR),
  backupDirAbs: path.isAbsolute(parsed.data.BACKUP_DIR)
    ? parsed.data.BACKUP_DIR
    : path.resolve(process.cwd(), parsed.data.BACKUP_DIR),
  schedulerEnabled:
    parsed.data.NODE_ENV !== 'test' &&
    (parsed.data.FIVES_SCHEDULER_ENABLED ?? 'true') === 'true',
  maxUploadBytes: parsed.data.MAX_UPLOAD_MB * 1024 * 1024,
};
