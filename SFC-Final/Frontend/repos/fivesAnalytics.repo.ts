import { and, asc, desc, eq, gte, lte, type SQL } from 'drizzle-orm';
import { db } from '../db';
import {
  areas,
  fiveSActions,
  fiveSAudits,
  fiveSRedTags,
  fiveSSocLogs,
  gembaSignoff,
  kaizens,
  plants,
  zones,
} from '../db/schema';

export async function fetchAuditsForAnalytics(filters?: {
  plantId?: string;
  zoneId?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const conditions: SQL[] = [];
  if (filters?.plantId) conditions.push(eq(fiveSAudits.plantId, filters.plantId));
  if (filters?.zoneId) conditions.push(eq(fiveSAudits.zoneId, filters.zoneId));
  if (filters?.dateFrom) conditions.push(gte(fiveSAudits.auditDate, filters.dateFrom));
  if (filters?.dateTo) conditions.push(lte(fiveSAudits.auditDate, filters.dateTo));

  return db
    .select()
    .from(fiveSAudits)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(fiveSAudits.auditDate), desc(fiveSAudits.createdAt));
}

export async function fetchAllActionsRaw(plantId?: string) {
  return db
    .select()
    .from(fiveSActions)
    .where(plantId ? eq(fiveSActions.plantId, plantId) : undefined)
    .orderBy(desc(fiveSActions.createdAt));
}

export async function fetchAllRedTagsRaw(plantId?: string) {
  return db
    .select()
    .from(fiveSRedTags)
    .where(plantId ? eq(fiveSRedTags.plantId, plantId) : undefined)
    .orderBy(desc(fiveSRedTags.createdAt));
}

export async function fetchAllSocLogsRaw(plantId?: string) {
  return db
    .select()
    .from(fiveSSocLogs)
    .where(plantId ? eq(fiveSSocLogs.plantId, plantId) : undefined)
    .orderBy(desc(fiveSSocLogs.createdAt));
}

export async function fetchAllGembaSignoffsRaw(plantId?: string) {
  return db
    .select()
    .from(gembaSignoff)
    .where(plantId ? eq(gembaSignoff.plantId, plantId) : undefined)
    .orderBy(desc(gembaSignoff.signoffDate), desc(gembaSignoff.signedOffAt));
}

export async function fetchAllKaizensRaw(plantId?: string) {
  return db
    .select()
    .from(kaizens)
    .where(plantId ? eq(kaizens.plantId, plantId) : undefined)
    .orderBy(desc(kaizens.suggestionDate), desc(kaizens.createdAt));
}

export async function fetchMasterHierarchy() {
  const [plantRows, zoneRows, areaRows] = await Promise.all([
    db.select().from(plants).where(eq(plants.isActive, true)).orderBy(asc(plants.code)),
    db.select().from(zones).where(eq(zones.isActive, true)).orderBy(asc(zones.code)),
    db.select().from(areas).where(eq(areas.isActive, true)).orderBy(asc(areas.code)),
  ]);
  return { plants: plantRows, zones: zoneRows, areas: areaRows };
}
