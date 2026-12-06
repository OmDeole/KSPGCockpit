import { asc, eq } from 'drizzle-orm';
import { db } from '../db';
import { fiveSCapaRules, type UserRole } from '../db/schema';
import type { DbOrTx } from './sequence.repo';

export type FiveSCapaRuleRow = typeof fiveSCapaRules.$inferSelect;

export interface FiveSCapaRuleDto {
  id: string;
  scoreValue: number;
  pillar: string | null;
  priority: string;
  dueDays: number;
  defaultAssigneeRole: UserRole;
  isActive: boolean;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapRuleDto(row: FiveSCapaRuleRow): FiveSCapaRuleDto {
  return {
    id: row.id,
    scoreValue: row.scoreValue,
    pillar: row.pillar,
    priority: row.priority,
    dueDays: row.dueDays,
    defaultAssigneeRole: row.defaultAssigneeRole,
    isActive: row.isActive,
    updatedByUserId: row.updatedByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listCapaRules(
  includeInactive = false,
  executor: DbOrTx = db
): Promise<FiveSCapaRuleDto[]> {
  const rows = await executor
    .select()
    .from(fiveSCapaRules)
    .where(includeInactive ? undefined : eq(fiveSCapaRules.isActive, true))
    .orderBy(asc(fiveSCapaRules.scoreValue), asc(fiveSCapaRules.id));
  return rows.map(mapRuleDto);
}

export async function findCapaRuleById(
  id: string
): Promise<FiveSCapaRuleDto | null> {
  const [row] = await db
    .select()
    .from(fiveSCapaRules)
    .where(eq(fiveSCapaRules.id, id))
    .limit(1);
  return row ? mapRuleDto(row) : null;
}

export async function createCapaRule(
  input: typeof fiveSCapaRules.$inferInsert
): Promise<FiveSCapaRuleDto> {
  const [row] = await db.insert(fiveSCapaRules).values(input).returning();
  return mapRuleDto(row);
}

export async function updateCapaRule(
  id: string,
  updates: Partial<typeof fiveSCapaRules.$inferInsert>
): Promise<FiveSCapaRuleDto | null> {
  const [row] = await db
    .update(fiveSCapaRules)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(fiveSCapaRules.id, id))
    .returning();
  return row ? mapRuleDto(row) : null;
}

export async function upsertSeedCapaRule(
  input: typeof fiveSCapaRules.$inferInsert
): Promise<void> {
  await db
    .insert(fiveSCapaRules)
    .values(input)
    .onConflictDoNothing({ target: fiveSCapaRules.id });
}
