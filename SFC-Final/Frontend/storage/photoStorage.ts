import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { config } from '../lib/config';
import { ValidationError } from '../lib/errors';
import { db } from '../db';
import { mediaAssets } from '../db/schema';
import { eq } from 'drizzle-orm';

export type MediaModule =
  | 'fives-audit'
  | 'fives-redtag'
  | 'fives-action'
  | 'fives-soc'
  | 'kaizen'
  | 'ppsr'
  | 'seed';

export interface StoredMedia {
  id: string;
  url: string;
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

function sanitizeSvgBuffer(buf: Buffer): Buffer {
  const text = buf.toString('utf8');
  if (!text.toLowerCase().includes('<svg')) {
    throw new ValidationError('Invalid SVG image payload');
  }
  // Strip dangerous script tags or inline event handlers
  const cleaned = text
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  return Buffer.from(cleaned, 'utf8');
}

function validateMagicBytes(mimeType: string, buf: Buffer): Buffer {
  if (buf.length === 0) {
    throw new ValidationError('Uploaded image file is empty');
  }
  if (buf.length > config.maxUploadBytes) {
    throw new ValidationError(
      `Image size exceeds maximum allowed ${config.MAX_UPLOAD_MB} MB`
    );
  }

  if (mimeType === 'image/png') {
    if (
      buf.length < 8 ||
      buf[0] !== 0x89 ||
      buf[1] !== 0x50 ||
      buf[2] !== 0x4e ||
      buf[3] !== 0x47
    ) {
      throw new ValidationError('Invalid PNG file signature');
    }
    return buf;
  }

  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
      throw new ValidationError('Invalid JPEG file signature');
    }
    return buf;
  }

  if (mimeType === 'image/webp') {
    if (
      buf.length < 12 ||
      buf.subarray(0, 4).toString('ascii') !== 'RIFF' ||
      buf.subarray(8, 12).toString('ascii') !== 'WEBP'
    ) {
      throw new ValidationError('Invalid WebP file signature');
    }
    return buf;
  }

  if (mimeType === 'image/svg+xml') {
    return sanitizeSvgBuffer(buf);
  }

  throw new ValidationError(`Unsupported image type: ${mimeType}`);
}

function buildPublicUrl(objectKey: string): string {
  const normalizedKey = objectKey.replace(/\\/g, '/').replace(/^\/+/, '');
  if (config.PHOTO_STORAGE_DRIVER === 's3' && config.S3_PUBLIC_BASE_URL) {
    return `${config.S3_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${normalizedKey}`;
  }
  return `/uploads/${normalizedKey}`;
}

export async function saveImageBuffer(params: {
  buffer: Buffer;
  mimeType: string;
  module: MediaModule;
  originalName?: string;
  uploadedByUserId?: string | null;
}): Promise<StoredMedia> {
  const normalizedMime =
    params.mimeType.toLowerCase() === 'image/jpg'
      ? 'image/jpeg'
      : params.mimeType.toLowerCase().split(';')[0].trim();

  const ext = MIME_TO_EXT[normalizedMime];
  if (!ext) {
    throw new ValidationError(
      `Unsupported photo MIME type "${params.mimeType}". Allowed: PNG, JPEG, WebP, SVG.`
    );
  }

  const safeBuffer = validateMagicBytes(normalizedMime, params.buffer);
  const sha256 = crypto.createHash('sha256').update(safeBuffer).digest('hex');
  const id = `med-${crypto.randomUUID()}`;
  const objectKey = `${params.module}/${id}.${ext}`;
  const diskPath = path.join(config.uploadDirAbs, objectKey);

  await fs.mkdir(path.dirname(diskPath), { recursive: true });
  await fs.writeFile(diskPath, safeBuffer);

  const url = buildPublicUrl(objectKey);

  await db.insert(mediaAssets).values({
    id,
    storageDriver: config.PHOTO_STORAGE_DRIVER,
    module: params.module,
    objectKey,
    url,
    originalName: params.originalName || `${id}.${ext}`,
    mimeType: normalizedMime,
    sizeBytes: safeBuffer.length,
    sha256,
    uploadedByUserId: params.uploadedByUserId ?? null,
  });

  return {
    id,
    url,
    objectKey,
    mimeType: normalizedMime,
    sizeBytes: safeBuffer.length,
    sha256,
  };
}

function parseDataUri(dataUri: string): { mimeType: string; buffer: Buffer } {
  const commaIdx = dataUri.indexOf(',');
  if (commaIdx === -1) {
    throw new ValidationError('Malformed data URI image');
  }
  const header = dataUri.slice(5, commaIdx);
  const payload = dataUri.slice(commaIdx + 1);
  const parts = header.split(';').map((p) => p.trim());
  const mimeType = parts[0] || 'application/octet-stream';
  const isBase64 = parts.some((p) => p.toLowerCase() === 'base64');

  if (isBase64) {
    return {
      mimeType,
      buffer: Buffer.from(payload, 'base64'),
    };
  }

  let decoded = payload;
  try {
    decoded = decodeURIComponent(payload);
  } catch {
    decoded = payload;
  }
  return {
    mimeType,
    buffer: Buffer.from(decoded, 'utf8'),
  };
}

export async function resolvePhotoUrl(
  value: string | null | undefined,
  module: MediaModule,
  uploadedByUserId?: string | null
): Promise<string | null> {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:image/')) {
    const { mimeType, buffer } = parseDataUri(trimmed);
    const saved = await saveImageBuffer({
      buffer,
      mimeType,
      module,
      originalName: `${module}-capture.${MIME_TO_EXT[mimeType] || 'bin'}`,
      uploadedByUserId,
    });
    return saved.url;
  }

  if (trimmed.startsWith('data:') || trimmed.includes(';base64,')) {
    throw new ValidationError(
      'Raw non-image data URIs or inline base64 strings cannot be stored; upload via /api/uploads/photos'
    );
  }

  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed;
  }

  throw new ValidationError(
    'Invalid photo URL format. Expected /uploads/... path, http(s) URL, or image data URI for conversion.'
  );
}

export function assertNoBase64InUrl(
  value: string | null | undefined,
  fieldName = 'photoUrl'
): void {
  if (!value) return;
  if (value.startsWith('data:') || value.includes(';base64,')) {
    throw new ValidationError(
      `Field "${fieldName}" must be a stored URL and must not contain base64/data URI content.`
    );
  }
}

export async function ensureSeedSvgAsset(
  fileName: string,
  svgDataUriOrMarkup: string
): Promise<string> {
  const objectKey = `seed/${fileName}`;
  const diskPath = path.join(config.uploadDirAbs, objectKey);
  const url = buildPublicUrl(objectKey);

  let rawMarkup = svgDataUriOrMarkup;
  if (svgDataUriOrMarkup.startsWith('data:image/svg+xml')) {
    rawMarkup = parseDataUri(svgDataUriOrMarkup).buffer.toString('utf8');
  }
  const safeBuffer = sanitizeSvgBuffer(Buffer.from(rawMarkup, 'utf8'));
  const sha256 = crypto.createHash('sha256').update(safeBuffer).digest('hex');

  await fs.mkdir(path.dirname(diskPath), { recursive: true });
  await fs.writeFile(diskPath, safeBuffer);

  const existing = await db
    .select({ id: mediaAssets.id })
    .from(mediaAssets)
    .where(eq(mediaAssets.objectKey, objectKey))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(mediaAssets).values({
      id: `med-seed-${fileName.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
      storageDriver: config.PHOTO_STORAGE_DRIVER,
      module: 'seed',
      objectKey,
      url,
      originalName: fileName,
      mimeType: 'image/svg+xml',
      sizeBytes: safeBuffer.length,
      sha256,
      uploadedByUserId: null,
    });
  }

  return url;
}
