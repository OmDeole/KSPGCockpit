import { and, asc, eq } from 'drizzle-orm';
import { db } from '../db';
import { checklistTemplate } from '../db/schema';
import type { DbOrTx } from './sequence.repo';

export type ChecklistTemplateRow = typeof checklistTemplate.$inferSelect;

export interface ChecklistTemplateDto {
  id: string;
  sortOrder: number;
  pillar: string;
  checkpoint: string;
  criteria: string;
  standard: string;
  weight: number;
  isActive: boolean;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapTemplateDto(row: ChecklistTemplateRow): ChecklistTemplateDto {
  return {
    id: row.id,
    sortOrder: row.sortOrder,
    pillar: row.pillar,
    checkpoint: row.checkpoint,
    criteria: row.criteria,
    standard: row.standard,
    weight: Number(row.weight),
    isActive: row.isActive,
    updatedByUserId: row.updatedByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listTemplates(
  options?: { includeInactive?: boolean; pillar?: string },
  executor: DbOrTx = db
): Promise<ChecklistTemplateDto[]> {
  const conditions = [];
  if (!options?.includeInactive) {
    conditions.push(eq(checklistTemplate.isActive, true));
  }
  if (options?.pillar) {
    conditions.push(eq(checklistTemplate.pillar, options.pillar));
  }

  const rows = await executor
    .select()
    .from(checklistTemplate)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(checklistTemplate.sortOrder), asc(checklistTemplate.id));

  return rows.map(mapTemplateDto);
}

export async function findTemplateById(
  id: string,
  executor: DbOrTx = db
): Promise<ChecklistTemplateDto | null> {
  const [row] = await executor
    .select()
    .from(checklistTemplate)
    .where(eq(checklistTemplate.id, id))
    .limit(1);
  return row ? mapTemplateDto(row) : null;
}

export async function createTemplate(
  input: typeof checklistTemplate.$inferInsert
): Promise<ChecklistTemplateDto> {
  const [row] = await db.insert(checklistTemplate).values(input).returning();
  return mapTemplateDto(row);
}

export async function updateTemplate(
  id: string,
  updates: Partial<typeof checklistTemplate.$inferInsert>
): Promise<ChecklistTemplateDto | null> {
  const [row] = await db
    .update(checklistTemplate)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(checklistTemplate.id, id))
    .returning();
  return row ? mapTemplateDto(row) : null;
}

export async function upsertSeedTemplate(
  input: typeof checklistTemplate.$inferInsert
): Promise<void> {
  await db
    .insert(checklistTemplate)
    .values(input)
    .onConflictDoNothing({ target: checklistTemplate.id });
}

export async function deactivateTemplate(
  id: string,
  updatedByUserId: string | null
): Promise<ChecklistTemplateDto | null> {
  const [row] = await db
    .update(checklistTemplate)
    .set({ isActive: false, updatedByUserId, updatedAt: new Date() })
    .where(eq(checklistTemplate.id, id))
    .returning();
  return row ? mapTemplateDto(row) : null;
}
