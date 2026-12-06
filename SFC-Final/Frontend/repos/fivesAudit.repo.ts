import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  type SQL,
} from 'drizzle-orm';
import { db, type DbClient } from '../db';
import {
  fiveSActions,
  fiveSAuditChecklistItems,
  fiveSAudits,
  plants,
} from '../db/schema';
import { mapActionDto, type FiveSActionDto } from './fivesAction.repo';

export type FiveSAuditRow = typeof fiveSAudits.$inferSelect;
export type FiveSChecklistRow = typeof fiveSAuditChecklistItems.$inferSelect;
export type AuditTx = Pick<
  DbClient,
  'execute' | 'select' | 'insert' | 'update' | 'delete'
>;

export interface AuditPaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface FiveSAuditDto {
  id: string;
  auditNo: string;
  auditDate: string;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  area: string;
  plantZone: string;
  auditorUserId: string | null;
  auditor: string;
  shift: string;
  auditType: string;
  sortScore: number;
  setInOrderScore: number;
  shineScore: number;
  standardizeScore: number;
  sustainScore: number;
  totalScore: number;
  grade: string;
  status: string;
  reviewStatus: string;
  isLocked: boolean;
  reviewedByUserId: string | null;
  reviewedBy: string;
  reviewedAt: string | null;
  lockedByUserId: string | null;
  lockedAt: string | null;
  reviewNotes: string;
  remarks: string;
  strengths: string[];
  opportunities: string[];
  photoBefore: string;
  photoAfter: string;
  checklist: Array<{
    id: string;
    templateId: string | null;
    pillar: string;
    checkpoint: string;
    criteria: string;
    standard: string;
    weight: number;
    score: number;
    findingNotes?: string;
    photoUrl?: string;
  }>;
  actionItems: FiveSActionDto[];
  createdByUserId: string | null;
  createdAt: string;
}

export interface AuditListFilters {
  page?: number;
  pageSize?: number;
  limit?: number;
  plantId?: string;
  plant?: string;
  zoneId?: string;
  areaId?: string;
  area?: string;
  date?: string;
  auditDate?: string;
  dateFrom?: string;
  dateTo?: string;
  grade?: string;
  status?: string;
  reviewStatus?: string;
  isLocked?: boolean;
  auditor?: string;
  auditorUserId?: string;
  search?: string;
  sortBy?: 'auditDate' | 'totalScore' | 'grade' | 'area' | 'auditNo' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

function mapAuditDto(
  row: FiveSAuditRow,
  items: FiveSChecklistRow[],
  actions: FiveSActionDto[] = []
): FiveSAuditDto {
  return {
    id: row.id,
    auditNo: row.auditNo,
    auditDate: row.auditDate,
    plantId: row.plantId,
    zoneId: row.zoneId,
    areaId: row.areaId,
    area: row.area,
    plantZone: row.plantZone,
    auditorUserId: row.auditorUserId,
    auditor: row.auditor,
    shift: row.shift,
    auditType: row.auditType,
    sortScore: Number(row.sortScore),
    setInOrderScore: Number(row.setInOrderScore),
    shineScore: Number(row.shineScore),
    standardizeScore: Number(row.standardizeScore),
    sustainScore: Number(row.sustainScore),
    totalScore: row.totalScore,
    grade: row.grade,
    status: row.status,
    reviewStatus: row.reviewStatus,
    isLocked: row.isLocked,
    reviewedByUserId: row.reviewedByUserId,
    reviewedBy: row.reviewedBy || '',
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    lockedByUserId: row.lockedByUserId,
    lockedAt: row.lockedAt ? row.lockedAt.toISOString() : null,
    reviewNotes: row.reviewNotes || '',
    remarks: row.remarks,
    strengths: row.strengths || [],
    opportunities: row.opportunities || [],
    photoBefore: row.photoBefore || '',
    photoAfter: row.photoAfter || '',
    checklist: items.map((c) => ({
      id: c.checkpointId,
      templateId: c.templateId ?? c.checkpointId,
      pillar: c.pillar,
      checkpoint: c.checkpoint,
      criteria: c.criteria,
      standard: c.standard,
      weight: Number(c.weight ?? 1),
      score: c.score,
      ...(c.findingNotes ? { findingNotes: c.findingNotes } : {}),
      ...(c.photoUrl ? { photoUrl: c.photoUrl } : {}),
    })),
    actionItems: actions,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function withAuditTransaction<T>(
  fn: (tx: AuditTx) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => fn(tx));
}

export async function listAudits(
  filters?: AuditListFilters
): Promise<{ items: FiveSAuditDto[]; meta: AuditPaginationMeta }> {
  const conditions: SQL[] = [];

  if (filters?.plantId) conditions.push(eq(fiveSAudits.plantId, filters.plantId));
  if (filters?.plant) {
    const plantQuery = filters.plant.trim();
    const matchedPlants = await db
      .select({ id: plants.id })
      .from(plants)
      .where(
        or(
          eq(plants.id, plantQuery),
          ilike(plants.code, `%${plantQuery}%`),
          ilike(plants.name, `%${plantQuery}%`)
        )
      );
    const matchingPlantIds = matchedPlants.map((p) => p.id);
    if (matchingPlantIds.length > 0) {
      conditions.push(
        or(
          inArray(fiveSAudits.plantId, matchingPlantIds),
          ilike(fiveSAudits.plantZone, `%${plantQuery}%`)
        )!
      );
    } else {
      conditions.push(ilike(fiveSAudits.plantZone, `%${plantQuery}%`));
    }
  }

  if (filters?.zoneId) conditions.push(eq(fiveSAudits.zoneId, filters.zoneId));
  if (filters?.areaId) conditions.push(eq(fiveSAudits.areaId, filters.areaId));
  if (filters?.area) conditions.push(ilike(fiveSAudits.area, `%${filters.area}%`));

  const exactDate = filters?.auditDate || filters?.date;
  if (exactDate) conditions.push(eq(fiveSAudits.auditDate, exactDate));
  if (filters?.dateFrom) conditions.push(gte(fiveSAudits.auditDate, filters.dateFrom));
  if (filters?.dateTo) conditions.push(lte(fiveSAudits.auditDate, filters.dateTo));

  if (filters?.grade) conditions.push(eq(fiveSAudits.grade, filters.grade));
  if (filters?.status) conditions.push(eq(fiveSAudits.status, filters.status));
  if (filters?.reviewStatus) {
    conditions.push(eq(fiveSAudits.reviewStatus, filters.reviewStatus));
  }
  if (filters?.isLocked !== undefined) {
    conditions.push(eq(fiveSAudits.isLocked, filters.isLocked));
  }
  if (filters?.auditorUserId) {
    conditions.push(eq(fiveSAudits.auditorUserId, filters.auditorUserId));
  }
  if (filters?.auditor) {
    conditions.push(ilike(fiveSAudits.auditor, `%${filters.auditor}%`));
  }
  if (filters?.search) {
    const q = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(fiveSAudits.area, q),
        ilike(fiveSAudits.auditor, q),
        ilike(fiveSAudits.remarks, q),
        ilike(fiveSAudits.auditNo, q),
        ilike(fiveSAudits.plantZone, q)
      )!
    );
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const [{ total: totalRaw }] = await db
    .select({ total: count() })
    .from(fiveSAudits)
    .where(whereClause);
  const total = Number(totalRaw ?? 0);

  const page = Math.max(1, Number(filters?.page ?? 1));
  const pageSize = Math.min(
    100,
    Math.max(1, Number(filters?.pageSize ?? filters?.limit ?? 20))
  );
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const offset = (page - 1) * pageSize;

  const sortOrderFn = filters?.sortOrder === 'asc' ? asc : desc;
  const sortColumnMap = {
    auditDate: fiveSAudits.auditDate,
    totalScore: fiveSAudits.totalScore,
    grade: fiveSAudits.grade,
    area: fiveSAudits.area,
    auditNo: fiveSAudits.auditNo,
    createdAt: fiveSAudits.createdAt,
  } as const;
  const primarySortCol =
    sortColumnMap[filters?.sortBy ?? 'auditDate'] ?? fiveSAudits.auditDate;

  const auditRows = await db
    .select()
    .from(fiveSAudits)
    .where(whereClause)
    .orderBy(sortOrderFn(primarySortCol), desc(fiveSAudits.createdAt))
    .limit(pageSize)
    .offset(offset);

  const meta: AuditPaginationMeta = {
    page,
    pageSize,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };

  if (auditRows.length === 0) {
    return { items: [], meta };
  }

  const auditIds = auditRows.map((a) => a.id);
  const [checklistRows, actionRows] = await Promise.all([
    db
      .select()
      .from(fiveSAuditChecklistItems)
      .where(inArray(fiveSAuditChecklistItems.auditId, auditIds))
      .orderBy(asc(fiveSAuditChecklistItems.sortOrder)),
    db
      .select()
      .from(fiveSActions)
      .where(inArray(fiveSActions.auditId, auditIds))
      .orderBy(asc(fiveSActions.actionNo)),
  ]);

  const checklistByAudit = new Map<string, FiveSChecklistRow[]>();
  for (const item of checklistRows) {
    const list = checklistByAudit.get(item.auditId) ?? [];
    list.push(item);
    checklistByAudit.set(item.auditId, list);
  }

  const actionsByAudit = new Map<string, FiveSActionDto[]>();
  for (const act of actionRows) {
    if (!act.auditId) continue;
    const list = actionsByAudit.get(act.auditId) ?? [];
    list.push(mapActionDto(act));
    actionsByAudit.set(act.auditId, list);
  }

  return {
    items: auditRows.map((a) =>
      mapAuditDto(a, checklistByAudit.get(a.id) ?? [], actionsByAudit.get(a.id) ?? [])
    ),
    meta,
  };
}

export async function findAuditById(
  id: string,
  executor: AuditTx = db
): Promise<FiveSAuditDto | null> {
  const [auditRow] = await executor
    .select()
    .from(fiveSAudits)
    .where(eq(fiveSAudits.id, id))
    .limit(1);

  if (!auditRow) return null;

  const [items, actions] = await Promise.all([
    executor
      .select()
      .from(fiveSAuditChecklistItems)
      .where(eq(fiveSAuditChecklistItems.auditId, id))
      .orderBy(asc(fiveSAuditChecklistItems.sortOrder)),
    executor
      .select()
      .from(fiveSActions)
      .where(eq(fiveSActions.auditId, id))
      .orderBy(asc(fiveSActions.actionNo)),
  ]);

  return mapAuditDto(
    auditRow,
    items,
    actions.map((act) => mapActionDto(act))
  );
}

export async function findLinkedActionsByAuditId(
  auditId: string,
  executor: AuditTx = db
): Promise<FiveSActionDto[]> {
  const rows = await executor
    .select()
    .from(fiveSActions)
    .where(eq(fiveSActions.auditId, auditId))
    .orderBy(asc(fiveSActions.actionNo));
  return rows.map((act) => mapActionDto(act));
}

export async function insertAuditWithItemsAndCapas(
  auditInput: typeof fiveSAudits.$inferInsert,
  checklistInputs: Array<typeof fiveSAuditChecklistItems.$inferInsert>,
  capaInputs: Array<typeof fiveSActions.$inferInsert>,
  executor: AuditTx = db
): Promise<FiveSAuditDto> {
  const [inserted] = await executor
    .insert(fiveSAudits)
    .values(auditInput)
    .returning();

  const insertedItems =
    checklistInputs.length > 0
      ? await executor
          .insert(fiveSAuditChecklistItems)
          .values(checklistInputs)
          .returning()
      : [];

  const insertedActions =
    capaInputs.length > 0
      ? await executor.insert(fiveSActions).values(capaInputs).returning()
      : [];

  return mapAuditDto(
    inserted,
    insertedItems,
    insertedActions.map((act) => mapActionDto(act))
  );
}

export async function updateAuditHeaderAndChecklist(
  id: string,
  updates: Partial<typeof fiveSAudits.$inferInsert>,
  checklistInputs?: Array<typeof fiveSAuditChecklistItems.$inferInsert>,
  newCapaInputs?: Array<typeof fiveSActions.$inferInsert>,
  executor: AuditTx = db
): Promise<FiveSAuditDto | null> {
  const [updated] = await executor
    .update(fiveSAudits)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(fiveSAudits.id, id))
    .returning();

  if (!updated) return null;

  if (checklistInputs) {
    await executor
      .delete(fiveSAuditChecklistItems)
      .where(eq(fiveSAuditChecklistItems.auditId, id));
    if (checklistInputs.length > 0) {
      await executor.insert(fiveSAuditChecklistItems).values(checklistInputs);
    }
  }

  if (newCapaInputs && newCapaInputs.length > 0) {
    await executor.insert(fiveSActions).values(newCapaInputs);
  }

  const [items, actions] = await Promise.all([
    executor
      .select()
      .from(fiveSAuditChecklistItems)
      .where(eq(fiveSAuditChecklistItems.auditId, id))
      .orderBy(asc(fiveSAuditChecklistItems.sortOrder)),
    executor
      .select()
      .from(fiveSActions)
      .where(eq(fiveSActions.auditId, id))
      .orderBy(asc(fiveSActions.actionNo)),
  ]);

  return mapAuditDto(
    updated,
    items,
    actions.map((act) => mapActionDto(act))
  );
}

export async function reviewAndLockAudit(
  id: string,
  reviewPatch: {
    reviewStatus: string;
    isLocked: boolean;
    reviewedByUserId: string | null;
    reviewedBy: string;
    reviewedAt: Date;
    lockedByUserId: string | null;
    lockedAt: Date | null;
    reviewNotes: string;
  },
  executor: AuditTx = db
): Promise<FiveSAuditDto | null> {
  const [updated] = await executor
    .update(fiveSAudits)
    .set({ ...reviewPatch, updatedAt: new Date() })
    .where(eq(fiveSAudits.id, id))
    .returning();

  if (!updated) return null;

  return findAuditById(id, executor);
}

export async function deleteAuditAndOpenCapas(
  id: string,
  executor: AuditTx = db
): Promise<boolean> {
  await executor
    .delete(fiveSActions)
    .where(and(eq(fiveSActions.auditId, id), eq(fiveSActions.status, 'Open')));

  const deleted = await executor
    .delete(fiveSAudits)
    .where(eq(fiveSAudits.id, id))
    .returning({ id: fiveSAudits.id });

  return deleted.length > 0;
}
