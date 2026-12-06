import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  ne,
  or,
  type SQL,
} from 'drizzle-orm';
import { db, type DbClient } from '../db';
import {
  fiveSActionAuditLogs,
  fiveSActions,
  fiveSPrioritySlas,
  kaizens,
  users,
} from '../db/schema';

export type FiveSActionRow = typeof fiveSActions.$inferSelect;
export type FiveSPrioritySlaRow = typeof fiveSPrioritySlas.$inferSelect;
export type FiveSActionAuditLogRow = typeof fiveSActionAuditLogs.$inferSelect;
export type ActionTx = Pick<
  DbClient,
  'execute' | 'select' | 'insert' | 'update' | 'delete'
>;

export const DEFAULT_PRIORITY_SLA_DAYS: Record<string, number> = {
  Critical: 2,
  High: 7,
  Medium: 14,
  Low: 30,
};

export type ActionSlaStatus =
  | 'Overdue'
  | 'Due Soon'
  | 'On Track'
  | 'On Time'
  | 'Closed Late';

export interface FiveSActionAuditLogDto {
  id: string;
  actionId: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string | null;
  changedByUserId: string | null;
  changedBy: string;
  changedByRole: string;
  changes: Record<string, { from: unknown; to: unknown }>;
  notes: string;
  changedAt: string;
}

export interface FiveSPrioritySlaDto {
  priority: string;
  slaDays: number;
  escalationDays: number;
  description: string;
  updatedByUserId: string | null;
  updatedAt: string;
}

export interface FiveSActionDto {
  id: string;
  actionNo: string;
  auditId: string;
  auditItemId: string | null;
  checkpointId: string | null;
  pillar: string;
  findingDescription: string;
  rootCause: string;
  correctiveAction: string;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  area: string;
  assignedToUserId: string | null;
  assignedTo: string;
  slaDueDays: number;
  targetDate: string;
  completedDate: string;
  inProgressAt: string | null;
  verifiedByUserId: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  verificationNotes: string;
  status: string;
  priority: string;
  isOverdue: boolean;
  overdueDays: number;
  daysUntilDue: number | null;
  slaStatus: ActionSlaStatus;
  photoBefore: string;
  photoAfter: string;
  linkedKaizenId: string;
  linkedKaizenSrNo: string | null;
  createdByUserId: string | null;
  createdAt: string;
  auditTrail?: FiveSActionAuditLogDto[];
}

export interface FiveSActionsMeta {
  total: number;
  openCount: number;
  inProgressCount: number;
  closedCount: number;
  overdueCount: number;
  dueSoonCount: number;
}

function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function diffCalendarDays(fromIso: string, toIso: string): number {
  const fromParts = fromIso.split('-').map((n) => Number(n));
  const toParts = toIso.split('-').map((n) => Number(n));
  if (
    fromParts.length !== 3 ||
    toParts.length !== 3 ||
    fromParts.some((n) => !Number.isFinite(n)) ||
    toParts.some((n) => !Number.isFinite(n))
  ) {
    return 0;
  }
  const fromMs = Date.UTC(fromParts[0], fromParts[1] - 1, fromParts[2]);
  const toMs = Date.UTC(toParts[0], toParts[1] - 1, toParts[2]);
  return Math.round((toMs - fromMs) / 86_400_000);
}

export function computeActionSlaMetrics(
  row: Pick<FiveSActionRow, 'status' | 'targetDate' | 'completedDate'>,
  todayIso: string = getTodayIso()
): {
  isOverdue: boolean;
  overdueDays: number;
  daysUntilDue: number | null;
  slaStatus: ActionSlaStatus;
} {
  if (row.status === 'Verified Closed') {
    const closedLate = Boolean(
      row.completedDate && row.targetDate && row.completedDate > row.targetDate
    );
    return {
      isOverdue: false,
      overdueDays: 0,
      daysUntilDue: null,
      slaStatus: closedLate ? 'Closed Late' : 'On Time',
    };
  }

  if (!row.targetDate) {
    return {
      isOverdue: false,
      overdueDays: 0,
      daysUntilDue: null,
      slaStatus: 'On Track',
    };
  }

  const delta = diffCalendarDays(todayIso, row.targetDate);
  const isOverdue = delta < 0;
  const overdueDays = delta < 0 ? Math.abs(delta) : 0;
  const slaStatus: ActionSlaStatus =
    delta < 0 ? 'Overdue' : delta <= 1 ? 'Due Soon' : 'On Track';

  return {
    isOverdue,
    overdueDays,
    daysUntilDue: delta,
    slaStatus,
  };
}

export function mapActionAuditLogDto(
  row: FiveSActionAuditLogRow
): FiveSActionAuditLogDto {
  return {
    id: row.id,
    actionId: row.actionId,
    eventType: row.eventType,
    fromStatus: row.fromStatus ?? null,
    toStatus: row.toStatus ?? null,
    changedByUserId: row.changedByUserId ?? null,
    changedBy: row.changedBy,
    changedByRole: row.changedByRole,
    changes: row.changes || {},
    notes: row.notes || '',
    changedAt: row.changedAt.toISOString(),
  };
}

function mapPrioritySlaDto(row: FiveSPrioritySlaRow): FiveSPrioritySlaDto {
  return {
    priority: row.priority,
    slaDays: row.slaDays,
    escalationDays: row.escalationDays,
    description: row.description,
    updatedByUserId: row.updatedByUserId,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapActionDto(
  row: FiveSActionRow,
  extras?: {
    verifiedBy?: string | null;
    linkedKaizenSrNo?: string | null;
    auditTrail?: FiveSActionAuditLogDto[];
    todayIso?: string;
  }
): FiveSActionDto {
  const slaMetrics = computeActionSlaMetrics(row, extras?.todayIso);
  return {
    id: row.id,
    actionNo: row.actionNo,
    auditId: row.auditId || '',
    auditItemId: row.auditItemId ?? null,
    checkpointId: row.checkpointId ?? null,
    pillar: row.pillar,
    findingDescription: row.findingDescription,
    rootCause: row.rootCause,
    correctiveAction: row.correctiveAction,
    plantId: row.plantId,
    zoneId: row.zoneId,
    areaId: row.areaId,
    area: row.area,
    assignedToUserId: row.assignedToUserId,
    assignedTo: row.assignedTo,
    slaDueDays: Number(
      row.slaDueDays ?? DEFAULT_PRIORITY_SLA_DAYS[row.priority] ?? 7
    ),
    targetDate: row.targetDate,
    completedDate: row.completedDate,
    inProgressAt: row.inProgressAt ? row.inProgressAt.toISOString() : null,
    verifiedByUserId: row.verifiedByUserId,
    verifiedBy: extras?.verifiedBy ?? null,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    verificationNotes: row.verificationNotes || '',
    status: row.status,
    priority: row.priority,
    ...slaMetrics,
    photoBefore: row.photoBefore || '',
    photoAfter: row.photoAfter || '',
    linkedKaizenId: row.linkedKaizenId,
    linkedKaizenSrNo: extras?.linkedKaizenSrNo ?? null,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
    ...(extras?.auditTrail ? { auditTrail: extras.auditTrail } : {}),
  };
}

async function enrichActionRows(
  rows: FiveSActionRow[],
  executor: ActionTx = db,
  includeAuditTrail = false
): Promise<FiveSActionDto[]> {
  if (rows.length === 0) return [];

  const todayIso = getTodayIso();
  const verifierIds = Array.from(
    new Set(
      rows
        .map((r) => r.verifiedByUserId)
        .filter((id): id is string => Boolean(id))
    )
  );
  const kaizenIds = Array.from(
    new Set(
      rows
        .map((r) => r.linkedKaizenId)
        .filter((id): id is string => Boolean(id && id.trim()))
    )
  );

  const [verifierRows, kaizenRows] = await Promise.all([
    verifierIds.length > 0
      ? executor
          .select({ id: users.id, displayLabel: users.displayLabel })
          .from(users)
          .where(inArray(users.id, verifierIds))
      : Promise.resolve([]),
    kaizenIds.length > 0
      ? executor
          .select({ id: kaizens.id, srNo: kaizens.srNo })
          .from(kaizens)
          .where(inArray(kaizens.id, kaizenIds))
      : Promise.resolve([]),
  ]);

  const verifierMap = new Map(verifierRows.map((u) => [u.id, u.displayLabel]));
  const kaizenSrMap = new Map(kaizenRows.map((k) => [k.id, k.srNo]));

  let trailByAction = new Map<string, FiveSActionAuditLogDto[]>();
  if (includeAuditTrail) {
    const actionIds = rows.map((r) => r.id);
    const logs = await executor
      .select()
      .from(fiveSActionAuditLogs)
      .where(inArray(fiveSActionAuditLogs.actionId, actionIds))
      .orderBy(asc(fiveSActionAuditLogs.changedAt), asc(fiveSActionAuditLogs.id));

    for (const log of logs) {
      const list = trailByAction.get(log.actionId) ?? [];
      list.push(mapActionAuditLogDto(log));
      trailByAction.set(log.actionId, list);
    }
  }

  return rows.map((row) =>
    mapActionDto(row, {
      verifiedBy: row.verifiedByUserId
        ? verifierMap.get(row.verifiedByUserId) ?? null
        : null,
      linkedKaizenSrNo: row.linkedKaizenId
        ? kaizenSrMap.get(row.linkedKaizenId) ?? null
        : null,
      auditTrail: includeAuditTrail
        ? trailByAction.get(row.id) ?? []
        : undefined,
      todayIso,
    })
  );
}

export async function withActionTransaction<T>(
  fn: (tx: ActionTx) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => fn(tx));
}

export async function listActionsWithMeta(filters?: {
  pillar?: string;
  status?: string;
  priority?: string;
  auditId?: string;
  area?: string;
  overdue?: boolean;
  search?: string;
}): Promise<{ items: FiveSActionDto[]; meta: FiveSActionsMeta }> {
  const todayIso = getTodayIso();
  const conditions: SQL[] = [];

  if (filters?.pillar) conditions.push(eq(fiveSActions.pillar, filters.pillar));
  if (filters?.status) conditions.push(eq(fiveSActions.status, filters.status));
  if (filters?.priority) conditions.push(eq(fiveSActions.priority, filters.priority));
  if (filters?.auditId) conditions.push(eq(fiveSActions.auditId, filters.auditId));
  if (filters?.area) conditions.push(ilike(fiveSActions.area, `%${filters.area}%`));

  if (filters?.overdue === true) {
    conditions.push(ne(fiveSActions.status, 'Verified Closed'));
    conditions.push(lt(fiveSActions.targetDate, todayIso));
  } else if (filters?.overdue === false) {
    conditions.push(
      or(
        eq(fiveSActions.status, 'Verified Closed'),
        gte(fiveSActions.targetDate, todayIso)
      )!
    );
  }

  if (filters?.search) {
    const q = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(fiveSActions.actionNo, q),
        ilike(fiveSActions.findingDescription, q),
        ilike(fiveSActions.correctiveAction, q),
        ilike(fiveSActions.area, q),
        ilike(fiveSActions.assignedTo, q)
      )!
    );
  }

  const rows = await db
    .select()
    .from(fiveSActions)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(fiveSActions.createdAt));

  const items = await enrichActionRows(rows, db, false);

  const meta: FiveSActionsMeta = {
    total: items.length,
    openCount: items.filter((i) => i.status === 'Open').length,
    inProgressCount: items.filter((i) => i.status === 'In Progress').length,
    closedCount: items.filter((i) => i.status === 'Verified Closed').length,
    overdueCount: items.filter((i) => i.isOverdue).length,
    dueSoonCount: items.filter((i) => i.slaStatus === 'Due Soon').length,
  };

  return { items, meta };
}

export async function listActions(filters?: {
  pillar?: string;
  status?: string;
  priority?: string;
  auditId?: string;
}): Promise<FiveSActionDto[]> {
  const { items } = await listActionsWithMeta(filters);
  return items;
}

export async function findActionById(
  id: string,
  executor: ActionTx = db,
  includeAuditTrail = false
): Promise<FiveSActionDto | null> {
  const [row] = await executor
    .select()
    .from(fiveSActions)
    .where(eq(fiveSActions.id, id))
    .limit(1);

  if (!row) return null;
  const [enriched] = await enrichActionRows([row], executor, includeAuditTrail);
  return enriched ?? null;
}

export async function createAction(
  input: typeof fiveSActions.$inferInsert,
  executor: ActionTx = db
): Promise<FiveSActionDto> {
  const [row] = await executor.insert(fiveSActions).values(input).returning();
  const [enriched] = await enrichActionRows([row], executor, false);
  return enriched;
}

export async function updateAction(
  id: string,
  updates: Partial<typeof fiveSActions.$inferInsert>,
  executor: ActionTx = db
): Promise<FiveSActionDto | null> {
  const [row] = await executor
    .update(fiveSActions)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(fiveSActions.id, id))
    .returning();
  if (!row) return null;
  const [enriched] = await enrichActionRows([row], executor, true);
  return enriched;
}

export async function deleteAction(id: string): Promise<FiveSActionDto | null> {
  const existing = await findActionById(id, db, false);
  if (!existing) return null;

  await db.delete(fiveSActions).where(eq(fiveSActions.id, id));
  return existing;
}

// ===================== Audit Trail Repository =====================

export async function insertAuditLog(
  entry: typeof fiveSActionAuditLogs.$inferInsert,
  executor: ActionTx = db
): Promise<FiveSActionAuditLogDto> {
  const [row] = await executor
    .insert(fiveSActionAuditLogs)
    .values(entry)
    .returning();
  return mapActionAuditLogDto(row);
}

export async function insertAuditLogs(
  entries: Array<typeof fiveSActionAuditLogs.$inferInsert>,
  executor: ActionTx = db
): Promise<void> {
  if (entries.length === 0) return;
  await executor.insert(fiveSActionAuditLogs).values(entries);
}

export async function listAuditLogsByActionId(
  actionId: string,
  executor: ActionTx = db
): Promise<FiveSActionAuditLogDto[]> {
  const rows = await executor
    .select()
    .from(fiveSActionAuditLogs)
    .where(eq(fiveSActionAuditLogs.actionId, actionId))
    .orderBy(asc(fiveSActionAuditLogs.changedAt), asc(fiveSActionAuditLogs.id));
  return rows.map(mapActionAuditLogDto);
}

// ===================== Priority SLA Repository =====================

export async function listPrioritySlas(
  executor: ActionTx = db
): Promise<FiveSPrioritySlaDto[]> {
  const rows = await executor.select().from(fiveSPrioritySlas);
  const order = ['Critical', 'High', 'Medium', 'Low'];
  const mapped = rows.map(mapPrioritySlaDto);

  if (mapped.length === 0) {
    return order.map((priority) => ({
      priority,
      slaDays: DEFAULT_PRIORITY_SLA_DAYS[priority] ?? 7,
      escalationDays: 1,
      description: '',
      updatedByUserId: null,
      updatedAt: new Date().toISOString(),
    }));
  }

  return mapped.sort(
    (a, b) => order.indexOf(a.priority) - order.indexOf(b.priority)
  );
}

export async function findPrioritySla(
  priority: string,
  executor: ActionTx = db
): Promise<FiveSPrioritySlaDto> {
  const [row] = await executor
    .select()
    .from(fiveSPrioritySlas)
    .where(eq(fiveSPrioritySlas.priority, priority))
    .limit(1);

  if (row) return mapPrioritySlaDto(row);

  return {
    priority,
    slaDays: DEFAULT_PRIORITY_SLA_DAYS[priority] ?? 7,
    escalationDays: 1,
    description: '',
    updatedByUserId: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function upsertPrioritySla(
  priority: string,
  updates: {
    slaDays: number;
    escalationDays?: number;
    description?: string;
    updatedByUserId?: string | null;
  },
  executor: ActionTx = db
): Promise<FiveSPrioritySlaDto> {
  const existing = await findPrioritySla(priority, executor);
  const [row] = await executor
    .insert(fiveSPrioritySlas)
    .values({
      priority,
      slaDays: updates.slaDays,
      escalationDays: updates.escalationDays ?? existing.escalationDays ?? 1,
      description: updates.description ?? existing.description ?? '',
      updatedByUserId: updates.updatedByUserId ?? null,
    })
    .onConflictDoUpdate({
      target: fiveSPrioritySlas.priority,
      set: {
        slaDays: updates.slaDays,
        ...(updates.escalationDays !== undefined
          ? { escalationDays: updates.escalationDays }
          : {}),
        ...(updates.description !== undefined
          ? { description: updates.description }
          : {}),
        updatedByUserId: updates.updatedByUserId ?? null,
        updatedAt: new Date(),
      },
    })
    .returning();

  return mapPrioritySlaDto(row);
}
