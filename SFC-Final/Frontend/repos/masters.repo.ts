import { and, asc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../db';
import {
  areas,
  plants,
  users,
  zones,
  type UserRole,
} from '../db/schema';
import type { DbOrTx } from './sequence.repo';

export type SafeUserRecord = Omit<typeof users.$inferSelect, 'passwordHash'>;

function stripPasswordHash(user: typeof users.$inferSelect): SafeUserRecord {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

// ===================== Plants =====================

export async function listPlants(activeOnly = true) {
  return db
    .select()
    .from(plants)
    .where(activeOnly ? eq(plants.isActive, true) : undefined)
    .orderBy(asc(plants.code));
}

export async function findPlantById(id: string) {
  const [row] = await db.select().from(plants).where(eq(plants.id, id)).limit(1);
  return row ?? null;
}

export async function createPlant(input: typeof plants.$inferInsert) {
  const [row] = await db.insert(plants).values(input).returning();
  return row;
}

export async function updatePlant(
  id: string,
  updates: Partial<typeof plants.$inferInsert>
) {
  const [row] = await db
    .update(plants)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(plants.id, id))
    .returning();
  return row ?? null;
}

export async function upsertPlant(input: typeof plants.$inferInsert) {
  const [row] = await db
    .insert(plants)
    .values(input)
    .onConflictDoUpdate({
      target: plants.id,
      set: {
        code: input.code,
        name: input.name,
        city: input.city ?? '',
        state: input.state ?? '',
        isActive: input.isActive ?? true,
        updatedAt: new Date(),
      },
    })
    .returning();
  return row;
}

// ===================== Zones =====================

export async function listZones(plantId?: string, activeOnly = true) {
  const conditions = [];
  if (activeOnly) conditions.push(eq(zones.isActive, true));
  if (plantId) conditions.push(eq(zones.plantId, plantId));

  return db
    .select()
    .from(zones)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(zones.code));
}

export async function findZoneById(id: string) {
  const [row] = await db.select().from(zones).where(eq(zones.id, id)).limit(1);
  return row ?? null;
}

export async function createZone(input: typeof zones.$inferInsert) {
  const [row] = await db.insert(zones).values(input).returning();
  return row;
}

export async function updateZone(
  id: string,
  updates: Partial<typeof zones.$inferInsert>
) {
  const [row] = await db
    .update(zones)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(zones.id, id))
    .returning();
  return row ?? null;
}

export async function upsertZone(input: typeof zones.$inferInsert) {
  const [row] = await db
    .insert(zones)
    .values(input)
    .onConflictDoUpdate({
      target: zones.id,
      set: {
        plantId: input.plantId,
        code: input.code,
        name: input.name,
        minifactory: input.minifactory ?? '',
        isActive: input.isActive ?? true,
        updatedAt: new Date(),
      },
    })
    .returning();
  return row;
}

// ===================== Areas =====================

export async function listAreas(filters?: {
  plantId?: string;
  zoneId?: string;
  activeOnly?: boolean;
}) {
  const conditions = [];
  if (filters?.activeOnly !== false) conditions.push(eq(areas.isActive, true));
  if (filters?.plantId) conditions.push(eq(areas.plantId, filters.plantId));
  if (filters?.zoneId) conditions.push(eq(areas.zoneId, filters.zoneId));

  return db
    .select()
    .from(areas)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(areas.name));
}

export async function findAreaById(id: string) {
  const [row] = await db.select().from(areas).where(eq(areas.id, id)).limit(1);
  return row ?? null;
}

export async function findAreaByNameOrCode(nameOrCode: string) {
  const trimmed = nameOrCode.trim();
  if (!trimmed) return null;
  const [row] = await db
    .select()
    .from(areas)
    .where(or(ilike(areas.name, trimmed), ilike(areas.code, trimmed)))
    .limit(1);
  return row ?? null;
}

export async function createArea(input: typeof areas.$inferInsert) {
  const [row] = await db.insert(areas).values(input).returning();
  return row;
}

export async function updateArea(
  id: string,
  updates: Partial<typeof areas.$inferInsert>
) {
  const [row] = await db
    .update(areas)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(areas.id, id))
    .returning();
  return row ?? null;
}

export async function upsertArea(input: typeof areas.$inferInsert) {
  const [row] = await db
    .insert(areas)
    .values(input)
    .onConflictDoUpdate({
      target: areas.id,
      set: {
        plantId: input.plantId,
        zoneId: input.zoneId,
        code: input.code,
        name: input.name,
        minifactory: input.minifactory ?? '',
        ownerName: input.ownerName ?? '',
        targetScorePct: input.targetScorePct ?? 85,
        isActive: input.isActive ?? true,
        updatedAt: new Date(),
      },
    })
    .returning();
  return row;
}

// ===================== Users =====================

export async function listUsers(activeOnly = false): Promise<SafeUserRecord[]> {
  const rows = await db
    .select()
    .from(users)
    .where(activeOnly ? eq(users.isActive, true) : undefined)
    .orderBy(asc(users.fullName));
  return rows.map(stripPasswordHash);
}

export async function findUserById(id: string): Promise<SafeUserRecord | null> {
  const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return row ? stripPasswordHash(row) : null;
}

export async function findUserWithPasswordByLogin(login: string) {
  const trimmed = login.trim().toLowerCase();
  const [row] = await db
    .select()
    .from(users)
    .where(
      or(
        ilike(users.username, trimmed),
        ilike(users.email, trimmed),
        ilike(users.employeeCode, trimmed)
      )
    )
    .limit(1);
  return row ?? null;
}

export async function findUserByNameOrLabel(nameOrLabel: string): Promise<SafeUserRecord | null> {
  const trimmed = nameOrLabel.trim();
  if (!trimmed) return null;
  const [row] = await db
    .select()
    .from(users)
    .where(
      or(
        ilike(users.displayLabel, trimmed),
        ilike(users.fullName, trimmed),
        ilike(users.username, trimmed)
      )
    )
    .limit(1);
  return row ? stripPasswordHash(row) : null;
}

export async function createUser(input: typeof users.$inferInsert): Promise<SafeUserRecord> {
  const [row] = await db.insert(users).values(input).returning();
  return stripPasswordHash(row);
}

export async function updateUser(
  id: string,
  updates: Partial<{
    fullName: string;
    displayLabel: string;
    email: string;
    role: UserRole;
    designation: string;
    department: string;
    plantId: string | null;
    zoneId: string | null;
    areaId: string | null;
    isActive: boolean;
  }>
): Promise<SafeUserRecord | null> {
  const [row] = await db
    .update(users)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
  return row ? stripPasswordHash(row) : null;
}

export async function touchLastLogin(id: string): Promise<void> {
  await db
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, id));
}

export async function upsertSeedUser(input: typeof users.$inferInsert): Promise<SafeUserRecord> {
  const [row] = await db
    .insert(users)
    .values(input)
    .onConflictDoUpdate({
      target: users.id,
      set: {
        employeeCode: input.employeeCode,
        username: input.username,
        fullName: input.fullName,
        displayLabel: input.displayLabel,
        email: input.email,
        role: input.role,
        designation: input.designation ?? '',
        department: input.department ?? '',
        plantId: input.plantId ?? null,
        zoneId: input.zoneId ?? null,
        areaId: input.areaId ?? null,
        isActive: input.isActive ?? true,
        updatedAt: new Date(),
      },
    })
    .returning();
  return stripPasswordHash(row);
}

export async function findPreferredAssigneeByRole(
  role: UserRole,
  scope?: { areaId?: string | null; plantId?: string | null },
  executor: DbOrTx = db
): Promise<SafeUserRecord | null> {
  const candidates = await executor
    .select()
    .from(users)
    .where(and(eq(users.role, role), eq(users.isActive, true)))
    .orderBy(asc(users.id));

  if (candidates.length === 0) return null;

  const exactArea = scope?.areaId
    ? candidates.find((u) => u.areaId === scope.areaId)
    : undefined;
  if (exactArea) return stripPasswordHash(exactArea);

  const exactPlant = scope?.plantId
    ? candidates.find((u) => u.plantId === scope.plantId)
    : undefined;
  if (exactPlant) return stripPasswordHash(exactPlant);

  return stripPasswordHash(candidates[0]);
}
