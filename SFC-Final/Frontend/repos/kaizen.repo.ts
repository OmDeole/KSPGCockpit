import { desc, eq } from 'drizzle-orm';
import { db } from '../db';
import { impactActions, kaizens } from '../db/schema';
import type { DbOrTx } from './sequence.repo';

export type KaizenRow = typeof kaizens.$inferSelect;
export type ImpactActionRow = typeof impactActions.$inferSelect;

export interface KaizenDto {
  id: string;
  srNo: string;
  month: string;
  suggestionDate: string;
  title: string;
  problemBefore: string;
  counterMeasureAfter: string;
  area: string;
  minifactory: string;
  location: string;
  machine: string;
  closingTargetDate: string;
  implementedDate: string;
  costSave: number;
  benefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  ideaBy: string;
  implementedBy: string;
  preparedBy: string;
  approvedBy: string;
  verifiedBy: string;
  status: string;
  classification: string;
  remark: string;
  photoBefore: string;
  photoAfter: string;
  result: string;
  impactAssessment?: Record<string, unknown> | null;
  cftVotes?: Array<{ voterName: string; rank: 1 | 2 | 3 }> | null;
  plantId: string | null;
  areaId: string | null;
  createdByUserId: string | null;
  createdAt: string;
}

export interface ImpactActionDto {
  id: string;
  kaizenSrNo: string;
  kaizenTitle: string;
  department: string;
  category: string;
  impactDescription: string;
  assignedOwner: string;
  targetDate: string;
  status: string;
  actionTaken: string;
  closedDate: string;
  verifiedBy: string;
  createdAt: string;
}

function mapKaizenDto(row: KaizenRow): KaizenDto {
  return {
    id: row.id,
    srNo: row.srNo,
    month: row.month,
    suggestionDate: row.suggestionDate,
    title: row.title,
    problemBefore: row.problemBefore,
    counterMeasureAfter: row.counterMeasureAfter,
    area: row.area,
    minifactory: row.minifactory,
    location: row.location,
    machine: row.machine,
    closingTargetDate: row.closingTargetDate,
    implementedDate: row.implementedDate,
    costSave: row.costSave,
    benefits: row.benefits,
    ideaBy: row.ideaBy,
    implementedBy: row.implementedBy,
    preparedBy: row.preparedBy,
    approvedBy: row.approvedBy,
    verifiedBy: row.verifiedBy,
    status: row.status,
    classification: row.classification,
    remark: row.remark,
    photoBefore: row.photoBefore || '',
    photoAfter: row.photoAfter || '',
    result: row.result,
    ...(row.impactAssessment ? { impactAssessment: row.impactAssessment } : {}),
    ...(row.cftVotes ? { cftVotes: row.cftVotes } : {}),
    plantId: row.plantId,
    areaId: row.areaId,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapImpactActionDto(row: ImpactActionRow): ImpactActionDto {
  return {
    id: row.id,
    kaizenSrNo: row.kaizenSrNo,
    kaizenTitle: row.kaizenTitle,
    department: row.department,
    category: row.category,
    impactDescription: row.impactDescription,
    assignedOwner: row.assignedOwner,
    targetDate: row.targetDate,
    status: row.status,
    actionTaken: row.actionTaken,
    closedDate: row.closedDate,
    verifiedBy: row.verifiedBy,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listKaizens(): Promise<KaizenDto[]> {
  const rows = await db
    .select()
    .from(kaizens)
    .orderBy(desc(kaizens.createdAt));
  return rows.map(mapKaizenDto);
}

export async function findKaizenById(
  id: string,
  executor: DbOrTx = db
): Promise<KaizenDto | null> {
  const [row] = await executor
    .select()
    .from(kaizens)
    .where(eq(kaizens.id, id))
    .limit(1);
  return row ? mapKaizenDto(row) : null;
}

export async function createKaizen(
  input: typeof kaizens.$inferInsert,
  executor: DbOrTx = db
): Promise<KaizenDto> {
  const [row] = await executor.insert(kaizens).values(input).returning();
  return mapKaizenDto(row);
}

export async function updateKaizen(
  id: string,
  updates: Partial<typeof kaizens.$inferInsert>
): Promise<KaizenDto | null> {
  const [row] = await db
    .update(kaizens)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(kaizens.id, id))
    .returning();
  return row ? mapKaizenDto(row) : null;
}

export async function listImpactActions(): Promise<ImpactActionDto[]> {
  const rows = await db
    .select()
    .from(impactActions)
    .orderBy(desc(impactActions.createdAt));
  return rows.map(mapImpactActionDto);
}

export async function findImpactActionById(
  id: string
): Promise<ImpactActionDto | null> {
  const [row] = await db
    .select()
    .from(impactActions)
    .where(eq(impactActions.id, id))
    .limit(1);
  return row ? mapImpactActionDto(row) : null;
}

export async function createImpactAction(
  input: typeof impactActions.$inferInsert
): Promise<ImpactActionDto> {
  const [row] = await db.insert(impactActions).values(input).returning();
  return mapImpactActionDto(row);
}

export async function updateImpactAction(
  id: string,
  updates: Partial<typeof impactActions.$inferInsert>
): Promise<ImpactActionDto | null> {
  const [row] = await db
    .update(impactActions)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(impactActions.id, id))
    .returning();
  return row ? mapImpactActionDto(row) : null;
}

export async function deleteImpactAction(
  id: string
): Promise<ImpactActionDto | null> {
  const [row] = await db
    .delete(impactActions)
    .where(eq(impactActions.id, id))
    .returning();
  return row ? mapImpactActionDto(row) : null;
}
