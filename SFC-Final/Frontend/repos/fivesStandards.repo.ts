import { and, asc, eq, type SQL } from 'drizzle-orm';
import { db } from '../db';
import { fiveSStandards } from '../db/schema';

export type FiveSStandardRow = typeof fiveSStandards.$inferSelect;

export interface FiveSStandardDto {
  id: string;
  category: string;
  code: string;
  pillar: string;
  title: string;
  subtitle: string;
  summary: string;
  rule: string;
  colorHex: string;
  visualMeta: Record<string, unknown>;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

function mapStandardDto(row: FiveSStandardRow): FiveSStandardDto {
  return {
    id: row.id,
    category: row.category,
    code: row.code,
    pillar: row.pillar,
    title: row.title,
    subtitle: row.subtitle,
    summary: row.summary,
    rule: row.rule,
    colorHex: row.colorHex,
    visualMeta: row.visualMeta || {},
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listStandards(options?: {
  category?: string;
  includeInactive?: boolean;
}): Promise<FiveSStandardDto[]> {
  const conditions: SQL[] = [];
  if (!options?.includeInactive) {
    conditions.push(eq(fiveSStandards.isActive, true));
  }
  if (options?.category) {
    conditions.push(eq(fiveSStandards.category, options.category));
  }

  const rows = await db
    .select()
    .from(fiveSStandards)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(fiveSStandards.category), asc(fiveSStandards.sortOrder), asc(fiveSStandards.id));

  return rows.map(mapStandardDto);
}
