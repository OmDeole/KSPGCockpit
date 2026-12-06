import { desc, eq } from 'drizzle-orm';
import { db } from '../db';
import { safetyIncidents } from '../db/schema';

export type SafetyIncidentRow = typeof safetyIncidents.$inferSelect;

export interface SafetyIncidentDto {
  id: string;
  incidentNo: string;
  incidentDate: string;
  type: string;
  area: string;
  description: string;
  reportedBy: string;
  immediateAction: string;
  status: string;
  targetDate: string;
  closedDate: string;
  createdAt: string;
}

function mapSafetyDto(row: SafetyIncidentRow): SafetyIncidentDto {
  return {
    id: row.id,
    incidentNo: row.incidentNo,
    incidentDate: row.incidentDate,
    type: row.type,
    area: row.area,
    description: row.description,
    reportedBy: row.reportedBy,
    immediateAction: row.immediateAction,
    status: row.status,
    targetDate: row.targetDate,
    closedDate: row.closedDate,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listSafetyIncidents(): Promise<SafetyIncidentDto[]> {
  const rows = await db
    .select()
    .from(safetyIncidents)
    .orderBy(desc(safetyIncidents.createdAt));
  return rows.map(mapSafetyDto);
}

export async function findSafetyIncidentById(
  id: string
): Promise<SafetyIncidentDto | null> {
  const [row] = await db
    .select()
    .from(safetyIncidents)
    .where(eq(safetyIncidents.id, id))
    .limit(1);
  return row ? mapSafetyDto(row) : null;
}

export async function createSafetyIncident(
  input: typeof safetyIncidents.$inferInsert
): Promise<SafetyIncidentDto> {
  const [row] = await db.insert(safetyIncidents).values(input).returning();
  return mapSafetyDto(row);
}

export async function updateSafetyIncident(
  id: string,
  updates: Partial<typeof safetyIncidents.$inferInsert>
): Promise<SafetyIncidentDto | null> {
  const [row] = await db
    .update(safetyIncidents)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(safetyIncidents.id, id))
    .returning();
  return row ? mapSafetyDto(row) : null;
}
