import { and, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db, type DbClient } from '../db';
import { fiveSRedTags } from '../db/schema';

export type FiveSRedTagRow = typeof fiveSRedTags.$inferSelect;
export type RedTagTx = Pick<
  DbClient,
  'execute' | 'select' | 'insert' | 'update' | 'delete'
>;

export const RED_TAG_HOLDING_LIMIT_DAYS = 15;

// PostgreSQL query-computed days_aged & overdue (> 15 days) expressions
const DAYS_AGED_SQL = sql<number>`
  CASE
    WHEN ${fiveSRedTags.status} = 'Disposed / Closed'
         AND ${fiveSRedTags.disposedDate} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
         AND ${fiveSRedTags.dateTagged} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      THEN GREATEST(0, (TO_DATE(${fiveSRedTags.disposedDate}, 'YYYY-MM-DD') - TO_DATE(${fiveSRedTags.dateTagged}, 'YYYY-MM-DD'))::int)
    WHEN ${fiveSRedTags.dateTagged} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      THEN GREATEST(0, ((TIMEZONE('UTC', NOW()))::date - TO_DATE(${fiveSRedTags.dateTagged}, 'YYYY-MM-DD'))::int)
    ELSE 0
  END
`;

const IS_OVERDUE_SQL = sql<boolean>`
  (
    ${fiveSRedTags.status} <> 'Disposed / Closed'
    AND ${fiveSRedTags.dateTagged} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    AND ((TIMEZONE('UTC', NOW()))::date - TO_DATE(${fiveSRedTags.dateTagged}, 'YYYY-MM-DD')) > ${RED_TAG_HOLDING_LIMIT_DAYS}
  )
`;

export interface FiveSRedTagDto {
  id: string;
  tagNo: string;
  dateTagged: string;
  daysAged: number;
  isOverdue: boolean;
  holdingLimitDays: number;
  taggedByUserId: string | null;
  taggedBy: string;
  itemDescription: string;
  category: string;
  quantity: string;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  areaFound: string;
  holdingLocation: string;
  reason: string;
  estimatedValueInr: number;
  actionRecommended: string;
  dispositionDeadline: string;
  dispositionApprovedBy: string;
  dispositionApprovedByUserId: string | null;
  disposedDate: string;
  dispositionNotes: string;
  status: string;
  photoUrl: string;
  auditId: string | null;
  sourceRedFlagId: string | null;
  sourceRedFlagNo: string | null;
  createdByUserId: string | null;
  createdAt: string;
}

export interface RedTagSummaryMeta {
  total: number;
  taggedCount: number;
  inHoldingCount: number;
  approvedCount: number;
  disposedCount: number;
  overdueCount: number;
  totalIdleValueInr: number;
}

function mapRedTagRecord(record: {
  row: FiveSRedTagRow;
  daysAged: number;
  isOverdue: boolean;
}): FiveSRedTagDto {
  const { row, daysAged, isOverdue } = record;
  return {
    id: row.id,
    tagNo: row.tagNo,
    dateTagged: row.dateTagged,
    daysAged: Number(daysAged ?? 0),
    isOverdue: Boolean(isOverdue),
    holdingLimitDays: RED_TAG_HOLDING_LIMIT_DAYS,
    taggedByUserId: row.taggedByUserId,
    taggedBy: row.taggedBy,
    itemDescription: row.itemDescription,
    category: row.category,
    quantity: row.quantity,
    plantId: row.plantId,
    zoneId: row.zoneId,
    areaId: row.areaId,
    areaFound: row.areaFound,
    holdingLocation: row.holdingLocation || '',
    reason: row.reason,
    estimatedValueInr: row.estimatedValueInr,
    actionRecommended: row.actionRecommended,
    dispositionDeadline: row.dispositionDeadline,
    dispositionApprovedBy: row.dispositionApprovedBy,
    dispositionApprovedByUserId: row.dispositionApprovedByUserId,
    disposedDate: row.disposedDate,
    dispositionNotes: row.dispositionNotes,
    status: row.status,
    photoUrl: row.photoUrl || '',
    auditId: row.auditId ?? null,
    sourceRedFlagId: row.sourceRedFlagId ?? null,
    sourceRedFlagNo: row.sourceRedFlagNo ?? null,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function withRedTagTransaction<T>(
  fn: (tx: RedTagTx) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => fn(tx));
}

export async function listRedTagsWithMeta(filters?: {
  status?: string;
  category?: string;
  areaId?: string;
  overdue?: boolean;
  sourceRedFlagId?: string;
  auditId?: string;
  search?: string;
}): Promise<{ items: FiveSRedTagDto[]; meta: RedTagSummaryMeta }> {
  const conditions: SQL[] = [];
  if (filters?.status && filters.status !== 'ALL') {
    conditions.push(eq(fiveSRedTags.status, filters.status));
  }
  if (filters?.category && filters.category !== 'ALL') {
    conditions.push(eq(fiveSRedTags.category, filters.category));
  }
  if (filters?.areaId) {
    conditions.push(eq(fiveSRedTags.areaId, filters.areaId));
  }
  if (filters?.sourceRedFlagId) {
    conditions.push(eq(fiveSRedTags.sourceRedFlagId, filters.sourceRedFlagId));
  }
  if (filters?.auditId) {
    conditions.push(eq(fiveSRedTags.auditId, filters.auditId));
  }
  if (filters?.overdue === true) {
    conditions.push(sql`${IS_OVERDUE_SQL} = true`);
  } else if (filters?.overdue === false) {
    conditions.push(sql`NOT (${IS_OVERDUE_SQL})`);
  }
  if (filters?.search) {
    const q = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(fiveSRedTags.tagNo, q),
        ilike(fiveSRedTags.itemDescription, q),
        ilike(fiveSRedTags.areaFound, q),
        ilike(fiveSRedTags.holdingLocation, q),
        ilike(fiveSRedTags.sourceRedFlagNo, q)
      )!
    );
  }

  const rows = await db
    .select({
      row: fiveSRedTags,
      daysAged: DAYS_AGED_SQL,
      isOverdue: IS_OVERDUE_SQL,
    })
    .from(fiveSRedTags)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(fiveSRedTags.createdAt));

  const items = rows.map(mapRedTagRecord);

  const meta: RedTagSummaryMeta = {
    total: items.length,
    taggedCount: items.filter((i) => i.status === 'Tagged').length,
    inHoldingCount: items.filter((i) => i.status === 'In Holding Area').length,
    approvedCount: items.filter((i) => i.status === 'Approved for Disposal').length,
    disposedCount: items.filter((i) => i.status === 'Disposed / Closed').length,
    overdueCount: items.filter((i) => i.isOverdue).length,
    totalIdleValueInr: items.reduce((acc, i) => acc + (i.estimatedValueInr || 0), 0),
  };

  return { items, meta };
}

export async function listRedTags(filters?: {
  status?: string;
  category?: string;
  areaId?: string;
  overdue?: boolean;
  sourceRedFlagId?: string;
  auditId?: string;
  search?: string;
}): Promise<FiveSRedTagDto[]> {
  const { items } = await listRedTagsWithMeta(filters);
  return items;
}

export async function findRedTagById(
  id: string,
  executor: RedTagTx = db
): Promise<FiveSRedTagDto | null> {
  const [record] = await executor
    .select({
      row: fiveSRedTags,
      daysAged: DAYS_AGED_SQL,
      isOverdue: IS_OVERDUE_SQL,
    })
    .from(fiveSRedTags)
    .where(eq(fiveSRedTags.id, id))
    .limit(1);
  return record ? mapRedTagRecord(record) : null;
}

export async function findRedTagBySourceRedFlag(
  sourceRedFlagId?: string,
  sourceRedFlagNo?: string,
  executor: RedTagTx = db
): Promise<FiveSRedTagDto | null> {
  const conditions: SQL[] = [];
  if (sourceRedFlagId) {
    conditions.push(eq(fiveSRedTags.sourceRedFlagId, sourceRedFlagId));
  }
  if (sourceRedFlagNo) {
    conditions.push(eq(fiveSRedTags.sourceRedFlagNo, sourceRedFlagNo));
  }
  if (conditions.length === 0) return null;

  const [record] = await executor
    .select({
      row: fiveSRedTags,
      daysAged: DAYS_AGED_SQL,
      isOverdue: IS_OVERDUE_SQL,
    })
    .from(fiveSRedTags)
    .where(conditions.length > 1 ? or(...conditions) : conditions[0])
    .limit(1);

  return record ? mapRedTagRecord(record) : null;
}

export async function createRedTag(
  input: typeof fiveSRedTags.$inferInsert,
  executor: RedTagTx = db
): Promise<FiveSRedTagDto> {
  const [inserted] = await executor
    .insert(fiveSRedTags)
    .values(input)
    .returning({ id: fiveSRedTags.id });
  return (await findRedTagById(inserted.id, executor))!;
}

export async function updateRedTag(
  id: string,
  updates: Partial<typeof fiveSRedTags.$inferInsert>,
  executor: RedTagTx = db
): Promise<FiveSRedTagDto | null> {
  const [updated] = await executor
    .update(fiveSRedTags)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(fiveSRedTags.id, id))
    .returning({ id: fiveSRedTags.id });
  if (!updated) return null;
  return findRedTagById(updated.id, executor);
}

export async function deleteRedTag(id: string): Promise<FiveSRedTagDto | null> {
  const existing = await findRedTagById(id, db);
  if (!existing) return null;
  await db.delete(fiveSRedTags).where(eq(fiveSRedTags.id, id));
  return existing;
}
