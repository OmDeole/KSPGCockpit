import { and, desc, eq, type SQL } from 'drizzle-orm';
import { db } from '../db';
import { fiveSNotifications } from '../db/schema';

export type FiveSNotificationRow = typeof fiveSNotifications.$inferSelect;

export interface FiveSNotificationDto {
  id: string;
  eventType: string;
  entityType: string;
  entityId: string;
  entityRef: string;
  severity: string;
  title: string;
  message: string;
  recipientRole: string;
  recipientUserId: string | null;
  deliveryChannel: string;
  deliveryStatus: string;
  webhookUrl: string;
  responseStatus: number | null;
  errorMessage: string;
  dedupeKey: string;
  payload: Record<string, unknown>;
  triggeredBy: string;
  createdAt: string;
}

function mapNotificationDto(row: FiveSNotificationRow): FiveSNotificationDto {
  return {
    id: row.id,
    eventType: row.eventType,
    entityType: row.entityType,
    entityId: row.entityId,
    entityRef: row.entityRef,
    severity: row.severity,
    title: row.title,
    message: row.message,
    recipientRole: row.recipientRole,
    recipientUserId: row.recipientUserId,
    deliveryChannel: row.deliveryChannel,
    deliveryStatus: row.deliveryStatus,
    webhookUrl: row.webhookUrl,
    responseStatus: row.responseStatus ?? null,
    errorMessage: row.errorMessage,
    dedupeKey: row.dedupeKey,
    payload: row.payload || {},
    triggeredBy: row.triggeredBy,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function insertNotificationIfNew(
  input: typeof fiveSNotifications.$inferInsert
): Promise<FiveSNotificationDto | null> {
  const [row] = await db
    .insert(fiveSNotifications)
    .values(input)
    .onConflictDoNothing({ target: fiveSNotifications.dedupeKey })
    .returning();
  return row ? mapNotificationDto(row) : null;
}

export async function updateNotificationDelivery(
  id: string,
  updates: Partial<typeof fiveSNotifications.$inferInsert>
): Promise<FiveSNotificationDto | null> {
  const [row] = await db
    .update(fiveSNotifications)
    .set(updates)
    .where(eq(fiveSNotifications.id, id))
    .returning();
  return row ? mapNotificationDto(row) : null;
}

export async function listNotifications(filters?: {
  eventType?: string;
  entityType?: string;
  severity?: string;
  limit?: number;
}): Promise<FiveSNotificationDto[]> {
  const conditions: SQL[] = [];
  if (filters?.eventType) {
    conditions.push(eq(fiveSNotifications.eventType, filters.eventType));
  }
  if (filters?.entityType) {
    conditions.push(eq(fiveSNotifications.entityType, filters.entityType));
  }
  if (filters?.severity) {
    conditions.push(eq(fiveSNotifications.severity, filters.severity));
  }

  const limit = Math.min(Math.max(filters?.limit ?? 50, 1), 200);
  const rows = await db
    .select()
    .from(fiveSNotifications)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(fiveSNotifications.createdAt))
    .limit(limit);

  return rows.map(mapNotificationDto);
}
