import { and, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { db, type DbClient } from '../db';
import { fiveSActions, fiveSSocLogs, kaizens, users } from '../db/schema';

export type FiveSSocRow = typeof fiveSSocLogs.$inferSelect;
export type SocTx = Pick<
  DbClient,
  'execute' | 'select' | 'insert' | 'update' | 'delete'
>;

// PostgreSQL query-computed overdue status & overdue days against target_date (UTC)
const IS_SOC_OVERDUE_SQL = sql<boolean>`
  (
    ${fiveSSocLogs.status} <> 'Eliminated'
    AND ${fiveSSocLogs.targetDate} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    AND TO_DATE(${fiveSSocLogs.targetDate}, 'YYYY-MM-DD') < (TIMEZONE('UTC', NOW()))::date
  )
`;

const OVERDUE_DAYS_SQL = sql<number>`
  CASE
    WHEN ${fiveSSocLogs.status} <> 'Eliminated'
         AND ${fiveSSocLogs.targetDate} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
         AND TO_DATE(${fiveSSocLogs.targetDate}, 'YYYY-MM-DD') < (TIMEZONE('UTC', NOW()))::date
      THEN GREATEST(0, ((TIMEZONE('UTC', NOW()))::date - TO_DATE(${fiveSSocLogs.targetDate}, 'YYYY-MM-DD'))::int)
    ELSE 0
  END
`;

export interface FiveSSocDto {
  id: string;
  socNo: string;
  dateFound: string;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  machineOrArea: string;
  contaminantType: string;
  sourceDescription: string;
  countermeasurePlanned: string;
  ownerUserId: string | null;
  owner: string;
  targetDate: string;
  status: string;
  isOverdue: boolean;
  overdueDays: number;
  inProgressAt: string | null;
  eliminatedDate: string;
  verifiedByUserId: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  verificationNotes: string;
  escalatedAt: string | null;
  escalatedByUserId: string | null;
  escalatedBy: string | null;
  escalationType: string;
  linkedCapaId: string | null;
  linkedCapaActionNo: string | null;
  linkedKaizenId: string | null;
  linkedKaizenSrNo: string | null;
  photoUrl: string;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SocSummaryMeta {
  total: number;
  openCount: number;
  inProgressCount: number;
  escalatedCount: number;
  eliminatedCount: number;
  overdueCount: number;
}

interface RawSocQueryRow {
  row: FiveSSocRow;
  isOverdue: boolean;
  overdueDays: number;
}

async function enrichSocRows(
  records: RawSocQueryRow[],
  executor: SocTx = db
): Promise<FiveSSocDto[]> {
  if (records.length === 0) return [];

  const userIds = Array.from(
    new Set(
      records
        .flatMap((r) => [r.row.verifiedByUserId, r.row.escalatedByUserId])
        .filter((v): v is string => Boolean(v))
    )
  );
  const capaIds = Array.from(
    new Set(
      records
        .map((r) => r.row.linkedCapaId)
        .filter((v): v is string => Boolean(v))
    )
  );
  const kaizenIds = Array.from(
    new Set(
      records
        .map((r) => r.row.linkedKaizenId)
        .filter((v): v is string => Boolean(v))
    )
  );

  const [userRows, capaRows, kaizenRows] = await Promise.all([
    userIds.length
      ? executor
          .select({ id: users.id, displayLabel: users.displayLabel })
          .from(users)
          .where(inArray(users.id, userIds))
      : Promise.resolve([]),
    capaIds.length
      ? executor
          .select({ id: fiveSActions.id, actionNo: fiveSActions.actionNo })
          .from(fiveSActions)
          .where(inArray(fiveSActions.id, capaIds))
      : Promise.resolve([]),
    kaizenIds.length
      ? executor
          .select({ id: kaizens.id, srNo: kaizens.srNo })
          .from(kaizens)
          .where(inArray(kaizens.id, kaizenIds))
      : Promise.resolve([]),
  ]);

  const userMap = new Map(userRows.map((u) => [u.id, u.displayLabel]));
  const capaMap = new Map(capaRows.map((c) => [c.id, c.actionNo]));
  const kaizenMap = new Map(kaizenRows.map((k) => [k.id, k.srNo]));

  return records.map(({ row, isOverdue, overdueDays }) => ({
    id: row.id,
    socNo: row.socNo,
    dateFound: row.dateFound,
    plantId: row.plantId,
    zoneId: row.zoneId,
    areaId: row.areaId,
    machineOrArea: row.machineOrArea,
    contaminantType: row.contaminantType,
    sourceDescription: row.sourceDescription,
    countermeasurePlanned: row.countermeasurePlanned,
    ownerUserId: row.ownerUserId,
    owner: row.owner,
    targetDate: row.targetDate,
    status: row.status,
    isOverdue: Boolean(isOverdue),
    overdueDays: Number(overdueDays ?? 0),
    inProgressAt: row.inProgressAt ? row.inProgressAt.toISOString() : null,
    eliminatedDate: row.eliminatedDate,
    verifiedByUserId: row.verifiedByUserId,
    verifiedBy: row.verifiedByUserId
      ? userMap.get(row.verifiedByUserId) ?? null
      : null,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    verificationNotes: row.verificationNotes,
    escalatedAt: row.escalatedAt ? row.escalatedAt.toISOString() : null,
    escalatedByUserId: row.escalatedByUserId,
    escalatedBy: row.escalatedByUserId
      ? userMap.get(row.escalatedByUserId) ?? null
      : null,
    escalationType: row.escalationType,
    linkedCapaId: row.linkedCapaId ?? null,
    linkedCapaActionNo: row.linkedCapaId
      ? capaMap.get(row.linkedCapaId) ?? null
      : null,
    linkedKaizenId: row.linkedKaizenId ?? null,
    linkedKaizenSrNo: row.linkedKaizenId
      ? kaizenMap.get(row.linkedKaizenId) ?? null
      : null,
    photoUrl: row.photoUrl || '',
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function withSocTransaction<T>(
  fn: (tx: SocTx) => Promise<T>
): Promise<T> {
  return db.transaction(async (tx) => fn(tx));
}

export async function listSocLogsWithMeta(filters?: {
  status?: string;
  contaminantType?: string;
  plantId?: string;
  overdue?: boolean;
  search?: string;
}): Promise<{ items: FiveSSocDto[]; meta: SocSummaryMeta }> {
  const conditions: SQL[] = [];
  if (filters?.status) conditions.push(eq(fiveSSocLogs.status, filters.status));
  if (filters?.contaminantType) {
    conditions.push(eq(fiveSSocLogs.contaminantType, filters.contaminantType));
  }
  if (filters?.plantId) {
    conditions.push(eq(fiveSSocLogs.plantId, filters.plantId));
  }
  if (filters?.overdue === true) {
    conditions.push(sql`${IS_SOC_OVERDUE_SQL} = true`);
  } else if (filters?.overdue === false) {
    conditions.push(sql`NOT (${IS_SOC_OVERDUE_SQL})`);
  }
  if (filters?.search) {
    const q = `%${filters.search}%`;
    conditions.push(
      or(
        ilike(fiveSSocLogs.socNo, q),
        ilike(fiveSSocLogs.machineOrArea, q),
        ilike(fiveSSocLogs.contaminantType, q),
        ilike(fiveSSocLogs.sourceDescription, q),
        ilike(fiveSSocLogs.countermeasurePlanned, q),
        ilike(fiveSSocLogs.owner, q)
      )!
    );
  }

  const rows = await db
    .select({
      row: fiveSSocLogs,
      isOverdue: IS_SOC_OVERDUE_SQL,
      overdueDays: OVERDUE_DAYS_SQL,
    })
    .from(fiveSSocLogs)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(fiveSSocLogs.createdAt));

  const items = await enrichSocRows(rows, db);
  const meta: SocSummaryMeta = {
    total: items.length,
    openCount: items.filter((i) => i.status === 'Open').length,
    inProgressCount: items.filter((i) => i.status === 'In Progress').length,
    escalatedCount: items.filter((i) => i.status === 'Escalated').length,
    eliminatedCount: items.filter((i) => i.status === 'Eliminated').length,
    overdueCount: items.filter((i) => i.isOverdue).length,
  };

  return { items, meta };
}

export async function listSocLogs(filters?: {
  status?: string;
  contaminantType?: string;
  plantId?: string;
  overdue?: boolean;
  search?: string;
}): Promise<FiveSSocDto[]> {
  const { items } = await listSocLogsWithMeta(filters);
  return items;
}

export async function findSocLogById(
  id: string,
  executor: SocTx = db
): Promise<FiveSSocDto | null> {
  const [record] = await executor
    .select({
      row: fiveSSocLogs,
      isOverdue: IS_SOC_OVERDUE_SQL,
      overdueDays: OVERDUE_DAYS_SQL,
    })
    .from(fiveSSocLogs)
    .where(eq(fiveSSocLogs.id, id))
    .limit(1);

  if (!record) return null;
  const [enriched] = await enrichSocRows([record], executor);
  return enriched ?? null;
}

export async function createSocLog(
  input: typeof fiveSSocLogs.$inferInsert,
  executor: SocTx = db
): Promise<FiveSSocDto> {
  const [row] = await executor.insert(fiveSSocLogs).values(input).returning();
  const found = await findSocLogById(row.id, executor);
  if (!found) {
    throw new Error(`Failed to reload created SOC log ${row.id}`);
  }
  return found;
}

export async function updateSocLog(
  id: string,
  updates: Partial<typeof fiveSSocLogs.$inferInsert>,
  executor: SocTx = db
): Promise<FiveSSocDto | null> {
  const [row] = await executor
    .update(fiveSSocLogs)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(fiveSSocLogs.id, id))
    .returning();
  if (!row) return null;
  return findSocLogById(row.id, executor);
}

export async function deleteSocLog(
  id: string,
  executor: SocTx = db
): Promise<FiveSSocDto | null> {
  const existing = await findSocLogById(id, executor);
  if (!existing) return null;
  await executor.delete(fiveSSocLogs).where(eq(fiveSSocLogs.id, id));
  return existing;
}
