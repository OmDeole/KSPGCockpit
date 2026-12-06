import { and, asc, desc, eq, gte, lte, type SQL } from 'drizzle-orm';
import { db, type DbClient } from '../db';
import { gembaSignoff, gembaTemplate } from '../db/schema';

export type GembaTemplateRow = typeof gembaTemplate.$inferSelect;
export type GembaSignoffRow = typeof gembaSignoff.$inferSelect;
export type GembaTx = Pick<
  DbClient,
  'execute' | 'select' | 'insert' | 'update' | 'delete'
>;

export interface GembaTemplateDto {
  id: string;
  sortOrder: number;
  pillar: string;
  task: string;
  detail: string;
  isActive: boolean;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GembaCheckedItemDto {
  templateId: string;
  task: string;
  checked: boolean;
  notes?: string;
}

export interface GembaSignoffDto {
  id: string;
  signoffNo: string;
  signoffDate: string;
  shift: string;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  zoneName: string;
  areaName: string;
  operatorUserId: string | null;
  operatorName: string;
  itemsChecked: GembaCheckedItemDto[];
  allItemsChecked: boolean;
  checkedCount: number;
  totalItemsCount: number;
  notes: string;
  status: string;
  signedOffAt: string;
  supervisorUserId: string | null;
  supervisorName: string;
  supervisorCosignedAt: string | null;
  supervisorNotes: string;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapTemplateDto(row: GembaTemplateRow): GembaTemplateDto {
  return {
    id: row.id,
    sortOrder: row.sortOrder,
    pillar: row.pillar,
    task: row.task,
    detail: row.detail,
    isActive: row.isActive,
    updatedByUserId: row.updatedByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapSignoffDto(row: GembaSignoffRow): GembaSignoffDto {
  const items = Array.isArray(row.itemsChecked) ? row.itemsChecked : [];
  return {
    id: row.id,
    signoffNo: row.signoffNo,
    signoffDate: row.signoffDate,
    shift: row.shift,
    plantId: row.plantId,
    zoneId: row.zoneId,
    areaId: row.areaId,
    zoneName: row.zoneName,
    areaName: row.areaName,
    operatorUserId: row.operatorUserId,
    operatorName: row.operatorName,
    itemsChecked: items,
    allItemsChecked: row.allItemsChecked,
    checkedCount: items.filter((i) => i.checked).length,
    totalItemsCount: items.length,
    notes: row.notes,
    status: row.status,
    signedOffAt: row.signedOffAt.toISOString(),
    supervisorUserId: row.supervisorUserId,
    supervisorName: row.supervisorName,
    supervisorCosignedAt: row.supervisorCosignedAt
      ? row.supervisorCosignedAt.toISOString()
      : null,
    supervisorNotes: row.supervisorNotes,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function withGembaTransaction<T>(
  fn: (tx: GembaTx) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => fn(tx));
}

// ===================== Gemba Template =====================

export async function listTemplates(
  options?: { includeInactive?: boolean; pillar?: string },
  executor: GembaTx = db
): Promise<GembaTemplateDto[]> {
  const conditions: SQL[] = [];
  if (!options?.includeInactive) {
    conditions.push(eq(gembaTemplate.isActive, true));
  }
  if (options?.pillar) {
    conditions.push(eq(gembaTemplate.pillar, options.pillar));
  }

  const rows = await executor
    .select()
    .from(gembaTemplate)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(gembaTemplate.sortOrder), asc(gembaTemplate.id));

  return rows.map(mapTemplateDto);
}

export async function findTemplateById(
  id: string,
  executor: GembaTx = db
): Promise<GembaTemplateDto | null> {
  const [row] = await executor
    .select()
    .from(gembaTemplate)
    .where(eq(gembaTemplate.id, id))
    .limit(1);
  return row ? mapTemplateDto(row) : null;
}

export async function createTemplate(
  input: typeof gembaTemplate.$inferInsert,
  executor: GembaTx = db
): Promise<GembaTemplateDto> {
  const [row] = await executor.insert(gembaTemplate).values(input).returning();
  return mapTemplateDto(row);
}

export async function updateTemplate(
  id: string,
  updates: Partial<typeof gembaTemplate.$inferInsert>,
  executor: GembaTx = db
): Promise<GembaTemplateDto | null> {
  const [row] = await executor
    .update(gembaTemplate)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(gembaTemplate.id, id))
    .returning();
  return row ? mapTemplateDto(row) : null;
}

// ===================== Gemba Sign-Offs =====================

export async function listSignoffs(filters?: {
  signoffDate?: string;
  dateFrom?: string;
  dateTo?: string;
  shift?: string;
  plantId?: string;
  zoneId?: string;
  areaId?: string;
  status?: string;
  limit?: number;
}): Promise<GembaSignoffDto[]> {
  const conditions: SQL[] = [];
  if (filters?.signoffDate) {
    conditions.push(eq(gembaSignoff.signoffDate, filters.signoffDate));
  }
  if (filters?.dateFrom) {
    conditions.push(gte(gembaSignoff.signoffDate, filters.dateFrom));
  }
  if (filters?.dateTo) {
    conditions.push(lte(gembaSignoff.signoffDate, filters.dateTo));
  }
  if (filters?.shift) {
    conditions.push(eq(gembaSignoff.shift, filters.shift));
  }
  if (filters?.plantId) {
    conditions.push(eq(gembaSignoff.plantId, filters.plantId));
  }
  if (filters?.zoneId) {
    conditions.push(eq(gembaSignoff.zoneId, filters.zoneId));
  }
  if (filters?.areaId) {
    conditions.push(eq(gembaSignoff.areaId, filters.areaId));
  }
  if (filters?.status) {
    conditions.push(eq(gembaSignoff.status, filters.status));
  }

  const limit = Math.min(Math.max(filters?.limit ?? 100, 1), 200);
  const rows = await db
    .select()
    .from(gembaSignoff)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(gembaSignoff.signoffDate), desc(gembaSignoff.signedOffAt))
    .limit(limit);

  return rows.map(mapSignoffDto);
}

export async function findSignoffById(
  id: string,
  executor: GembaTx = db
): Promise<GembaSignoffDto | null> {
  const [row] = await executor
    .select()
    .from(gembaSignoff)
    .where(eq(gembaSignoff.id, id))
    .limit(1);
  return row ? mapSignoffDto(row) : null;
}

export async function createSignoff(
  input: typeof gembaSignoff.$inferInsert,
  executor: GembaTx = db
): Promise<GembaSignoffDto> {
  const [row] = await executor.insert(gembaSignoff).values(input).returning();
  return mapSignoffDto(row);
}

export async function updateSignoff(
  id: string,
  updates: Partial<typeof gembaSignoff.$inferInsert>,
  executor: GembaTx = db
): Promise<GembaSignoffDto | null> {
  const [row] = await executor
    .update(gembaSignoff)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(gembaSignoff.id, id))
    .returning();
  return row ? mapSignoffDto(row) : null;
}

export async function findSignoffsInRange(filters: {
  dateFrom: string;
  dateTo: string;
  plantId?: string;
  zoneId?: string;
}): Promise<GembaSignoffDto[]> {
  const conditions: SQL[] = [
    gte(gembaSignoff.signoffDate, filters.dateFrom),
    lte(gembaSignoff.signoffDate, filters.dateTo),
  ];
  if (filters.plantId) {
    conditions.push(eq(gembaSignoff.plantId, filters.plantId));
  }
  if (filters.zoneId) {
    conditions.push(eq(gembaSignoff.zoneId, filters.zoneId));
  }

  const rows = await db
    .select()
    .from(gembaSignoff)
    .where(and(...conditions))
    .orderBy(asc(gembaSignoff.signoffDate), asc(gembaSignoff.signedOffAt));

  return rows.map(mapSignoffDto);
}
