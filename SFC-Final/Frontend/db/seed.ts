import crypto from 'crypto';
import path from 'path';
import bcrypt from 'bcryptjs';
import { and, eq, isNull } from 'drizzle-orm';
import { db, pool } from './index';
import { runMigrations } from './migrate';
import {
  fiveSActionAuditLogs,
  fiveSActions,
  fiveSAuditChecklistItems,
  fiveSAudits,
  fiveSPrioritySlas,
  fiveSRedTags,
  fiveSSocLogs,
  fiveSStandards,
  gembaSignoff,
  gembaTemplate,
  impactActions,
  kaizens,
  ppsrMeetings,
  ppsrReports,
  safetyIncidents,
} from './schema';
import {
  MASTER_AREAS,
  MASTER_PLANTS,
  MASTER_USERS,
  MASTER_ZONES,
  SEED_CAPA_RULES,
  SEED_FIVE_S_STANDARDS,
  SEED_GEMBA_TEMPLATE,
  SEED_PRIORITY_SLAS,
  SEED_SVGS,
} from './seedData';
import {
  buildSeedFiveSAudits,
  buildSeedKaizens,
  buildSeedRedTags,
  buildSeedSocLogs,
  buildSeedFiveSActions,
  SEED_GEMBA_SIGNOFFS,
  SEED_IMPACT_ACTIONS,
  SEED_PPSR_MEETINGS,
  SEED_PPSR_REPORTS,
  SEED_SAFETY_INCIDENTS,
  type SeedUrls,
} from './seedMockRecords';
import { ensureSeedSvgAsset } from '../storage/photoStorage';
import {
  upsertArea,
  upsertPlant,
  upsertSeedUser,
  upsertZone,
} from '../repos/masters.repo';
import { ensureSequenceAtLeast } from '../repos/sequence.repo';
import { upsertSeedTemplate } from '../repos/checklistTemplate.repo';
import { upsertSeedCapaRule } from '../repos/capaRule.repo';
import { DEFAULT_25_CHECKPOINTS } from '../services/fivesChecklist';

export const DEFAULT_PILOT_PASSWORD = 'Password@123';

export async function seedDatabase(): Promise<void> {
  await runMigrations();

  // 1. Externalize all seed SVGs to disk (`uploads/seed/*.svg`) so zero base64 exists in DB rows
  const urls: SeedUrls = {
    beforeAirLeak: await ensureSeedSvgAsset(SEED_SVGS.beforeAirLeak.file, SEED_SVGS.beforeAirLeak.markup),
    afterAirLeak: await ensureSeedSvgAsset(SEED_SVGS.afterAirLeak.file, SEED_SVGS.afterAirLeak.markup),
    beforeToolRack: await ensureSeedSvgAsset(SEED_SVGS.beforeToolRack.file, SEED_SVGS.beforeToolRack.markup),
    afterToolRack: await ensureSeedSvgAsset(SEED_SVGS.afterToolRack.file, SEED_SVGS.afterToolRack.markup),
    beforeShield: await ensureSeedSvgAsset(SEED_SVGS.beforeShield.file, SEED_SVGS.beforeShield.markup),
    afterShield: await ensureSeedSvgAsset(SEED_SVGS.afterShield.file, SEED_SVGS.afterShield.markup),
    beforeGeneric: await ensureSeedSvgAsset(SEED_SVGS.beforeGeneric.file, SEED_SVGS.beforeGeneric.markup),
    afterGeneric: await ensureSeedSvgAsset(SEED_SVGS.afterGeneric.file, SEED_SVGS.afterGeneric.markup),
    shadowBoard5s: await ensureSeedSvgAsset(SEED_SVGS.shadowBoard5s.file, SEED_SVGS.shadowBoard5s.markup),
    redTagItem5s: await ensureSeedSvgAsset(SEED_SVGS.redTagItem5s.file, SEED_SVGS.redTagItem5s.markup),
    floorDemarcation5s: await ensureSeedSvgAsset(SEED_SVGS.floorDemarcation5s.file, SEED_SVGS.floorDemarcation5s.markup),
    cleanInspect5s: await ensureSeedSvgAsset(SEED_SVGS.cleanInspect5s.file, SEED_SVGS.cleanInspect5s.markup),
  };

  // 2. Master Data: Plants -> Zones -> Areas -> Users
  for (const p of MASTER_PLANTS) {
    await upsertPlant(p);
  }
  for (const z of MASTER_ZONES) {
    await upsertZone(z);
  }
  for (const a of MASTER_AREAS) {
    await upsertArea(a);
  }

  const passwordHash = await bcrypt.hash(DEFAULT_PILOT_PASSWORD, 10);
  for (const u of MASTER_USERS) {
    await upsertSeedUser({
      ...u,
      passwordHash,
      isActive: true,
    });
  }

  // 2b. Seed 25-point 5S Checklist Template & Configurable CAPA Rules
  for (let idx = 0; idx < DEFAULT_25_CHECKPOINTS.length; idx++) {
    const cp = DEFAULT_25_CHECKPOINTS[idx];
    await upsertSeedTemplate({
      id: cp.id,
      sortOrder: idx + 1,
      pillar: cp.pillar,
      checkpoint: cp.checkpoint,
      criteria: cp.criteria,
      standard: cp.standard,
      weight: 1,
      isActive: true,
      updatedByUserId: 'usr-champion',
    });
  }

  for (const rule of SEED_CAPA_RULES) {
    await upsertSeedCapaRule(rule);
  }

  for (const sla of SEED_PRIORITY_SLAS) {
    await db
      .insert(fiveSPrioritySlas)
      .values(sla)
      .onConflictDoNothing({ target: fiveSPrioritySlas.priority });
  }

  // 3. Seed 5S Audits & 25-point Checklists
  const validTemplateIds = new Set(DEFAULT_25_CHECKPOINTS.map((c) => c.id));
  const audits = buildSeedFiveSAudits(urls);
  for (const audit of audits) {
    const { checklist, ...auditRow } = audit;
    const inserted = await db
      .insert(fiveSAudits)
      .values(auditRow)
      .onConflictDoNothing({ target: fiveSAudits.id })
      .returning({ id: fiveSAudits.id });

    if (inserted.length === 0 && audit.id === 'fs-1' && auditRow.isLocked) {
      await db
        .update(fiveSAudits)
        .set({
          reviewStatus: auditRow.reviewStatus,
          isLocked: auditRow.isLocked,
          reviewedByUserId: auditRow.reviewedByUserId,
          reviewedBy: auditRow.reviewedBy,
          reviewedAt: auditRow.reviewedAt,
          lockedByUserId: auditRow.lockedByUserId,
          lockedAt: auditRow.lockedAt,
          reviewNotes: auditRow.reviewNotes,
        })
        .where(and(eq(fiveSAudits.id, 'fs-1'), isNull(fiveSAudits.reviewedAt)));
    }

    if (inserted.length > 0 && checklist.length > 0) {
      await db.insert(fiveSAuditChecklistItems).values(
        checklist.map((item, idx) => ({
          id: `${audit.id}-${item.id}`,
          auditId: audit.id,
          templateId: validTemplateIds.has(item.id) ? item.id : null,
          checkpointId: item.id,
          sortOrder: idx + 1,
          pillar: item.pillar,
          checkpoint: item.checkpoint,
          criteria: item.criteria,
          standard: item.standard,
          weight: 1,
          score: item.score,
          findingNotes: item.findingNotes ?? '',
          photoUrl: null,
        }))
      );
    }
  }

  // Backfill template_id on any Phase 0 audit items missing template linkage
  for (const cp of DEFAULT_25_CHECKPOINTS) {
    await db
      .update(fiveSAuditChecklistItems)
      .set({ templateId: cp.id })
      .where(
        and(
          eq(fiveSAuditChecklistItems.checkpointId, cp.id),
          isNull(fiveSAuditChecklistItems.templateId)
        )
      );
  }

  // 4. Seed 5S Red Tags
  for (const rt of buildSeedRedTags(urls)) {
    const inserted = await db
      .insert(fiveSRedTags)
      .values(rt)
      .onConflictDoNothing({ target: fiveSRedTags.id })
      .returning({ id: fiveSRedTags.id });

    if (inserted.length === 0) {
      await db
        .update(fiveSRedTags)
        .set({
          holdingLocation: rt.holdingLocation ?? '',
          auditId: rt.auditId ?? null,
        })
        .where(and(eq(fiveSRedTags.id, rt.id), eq(fiveSRedTags.holdingLocation, '')));
    }
  }

  // 5. Seed 5S CAPA Actions + SLA / Audit Trail
  for (const act of buildSeedFiveSActions(urls)) {
    const inserted = await db
      .insert(fiveSActions)
      .values(act)
      .onConflictDoNothing({ target: fiveSActions.id })
      .returning({ id: fiveSActions.id });

    if (inserted.length === 0) {
      await db
        .update(fiveSActions)
        .set({
          auditItemId: act.auditItemId ?? null,
          checkpointId: act.checkpointId ?? null,
          slaDueDays: act.slaDueDays ?? 7,
          inProgressAt: act.inProgressAt ?? null,
          verifiedAt: act.verifiedAt ?? null,
          verificationNotes: act.verificationNotes ?? '',
        })
        .where(and(eq(fiveSActions.id, act.id), isNull(fiveSActions.inProgressAt)));
    }

    await db
      .insert(fiveSActionAuditLogs)
      .values({
        id: `audlog-${act.id}-created`,
        actionId: act.id,
        eventType: 'CREATED',
        fromStatus: null,
        toStatus: 'Open',
        changedByUserId: act.createdByUserId ?? null,
        changedBy: 'System Seed',
        changedByRole: '5S Champion',
        changes: {
          priority: { from: null, to: act.priority },
          targetDate: { from: null, to: act.targetDate },
          slaDueDays: { from: null, to: act.slaDueDays ?? 7 },
        },
        notes: `Seeded CAPA ${act.actionNo}`,
        changedAt: act.createdAt,
      })
      .onConflictDoNothing({ target: fiveSActionAuditLogs.id });

    if (act.status === 'In Progress' || act.status === 'Verified Closed') {
      await db
        .insert(fiveSActionAuditLogs)
        .values({
          id: `audlog-${act.id}-inprog`,
          actionId: act.id,
          eventType: 'STATUS_CHANGED',
          fromStatus: 'Open',
          toStatus: 'In Progress',
          changedByUserId: act.assignedToUserId ?? null,
          changedBy: act.assignedTo,
          changedByRole: 'Area Leader',
          changes: { status: { from: 'Open', to: 'In Progress' } },
          notes: 'Countermeasure execution started',
          changedAt: act.inProgressAt ?? act.createdAt,
        })
        .onConflictDoNothing({ target: fiveSActionAuditLogs.id });
    }

    if (act.status === 'Verified Closed') {
      await db
        .insert(fiveSActionAuditLogs)
        .values({
          id: `audlog-${act.id}-closed`,
          actionId: act.id,
          eventType: 'VERIFIED_CLOSED',
          fromStatus: 'In Progress',
          toStatus: 'Verified Closed',
          changedByUserId: act.verifiedByUserId ?? 'usr-champion',
          changedBy: 'Amit Mehta (Kaizen Lead)',
          changedByRole: '5S Champion',
          changes: {
            status: { from: 'In Progress', to: 'Verified Closed' },
            completedDate: { from: '', to: act.completedDate },
          },
          notes: act.verificationNotes || 'Verified closed after inspection',
          changedAt: act.verifiedAt ?? act.createdAt,
        })
        .onConflictDoNothing({ target: fiveSActionAuditLogs.id });
    }
  }

  // 6. Seed 5S SOC Logs
  for (const soc of buildSeedSocLogs(urls)) {
    await db
      .insert(fiveSSocLogs)
      .values(soc)
      .onConflictDoNothing({ target: fiveSSocLogs.id });

    if (soc.status === 'Eliminated' && soc.eliminatedDate) {
      await db
        .update(fiveSSocLogs)
        .set({
          inProgressAt: soc.inProgressAt ?? null,
          eliminatedDate: soc.eliminatedDate,
          verifiedByUserId: soc.verifiedByUserId ?? null,
          verifiedAt: soc.verifiedAt ?? null,
          verificationNotes: soc.verificationNotes ?? '',
        })
        .where(
          and(
            eq(fiveSSocLogs.id, soc.id),
            isNull(fiveSSocLogs.verifiedByUserId)
          )
        );
    }
  }

  // 6b. Seed Gemba 3S Routine Template & Sample Signoffs
  for (const tpl of SEED_GEMBA_TEMPLATE) {
    await db
      .insert(gembaTemplate)
      .values(tpl)
      .onConflictDoNothing({ target: gembaTemplate.id });
  }

  for (const signoff of SEED_GEMBA_SIGNOFFS) {
    await db
      .insert(gembaSignoff)
      .values(signoff)
      .onConflictDoNothing({ target: gembaSignoff.id });
  }

  // 6c. Seed Visual 5S Standards & OPL Library
  for (const std of SEED_FIVE_S_STANDARDS) {
    await db
      .insert(fiveSStandards)
      .values(std)
      .onConflictDoNothing({ target: fiveSStandards.id });
  }

  // 7. Seed Supporting Modules (Kaizens, Impact Actions, Safety, PPSR)
  for (const kz of buildSeedKaizens(urls)) {
    await db
      .insert(kaizens)
      .values(kz)
      .onConflictDoNothing({ target: kaizens.id });
  }

  for (const ia of SEED_IMPACT_ACTIONS) {
    await db
      .insert(impactActions)
      .values(ia)
      .onConflictDoNothing({ target: impactActions.id });
  }

  for (const sf of SEED_SAFETY_INCIDENTS) {
    await db
      .insert(safetyIncidents)
      .values(sf)
      .onConflictDoNothing({ target: safetyIncidents.id });
  }

  for (const ppsr of SEED_PPSR_REPORTS) {
    await db
      .insert(ppsrReports)
      .values(ppsr)
      .onConflictDoNothing({ target: ppsrReports.id });
  }

  for (const mtg of SEED_PPSR_MEETINGS) {
    await db
      .insert(ppsrMeetings)
      .values(mtg)
      .onConflictDoNothing({ target: ppsrMeetings.id });
  }

  // 8. Initialize / advance number sequences to match seeded records
  await ensureSequenceAtLeast('FS', 2026, 4, 3);
  await ensureSequenceAtLeast('RT', 2026, 6, 3);
  await ensureSequenceAtLeast('ACT', 2026, 5, 3);
  await ensureSequenceAtLeast('SOC', 2026, 4, 3);
  await ensureSequenceAtLeast('GMB', 2026, 2, 3);
  await ensureSequenceAtLeast('KZ', 2026, 20, 3);
  await ensureSequenceAtLeast('PPSR', 2026, 3, 3);
  await ensureSequenceAtLeast('SF', 2026, 2, 3);

  void crypto;
}

const isEntrypoint =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith(path.join('db', 'seed.ts'));

if (isEntrypoint) {
  seedDatabase()
    .then(async () => {
      console.log(
        '[db:seed] Seeded master data, 5S records, supporting records, disk SVGs, and sequences successfully.'
      );
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[db:seed] Seed failed:', err);
      await pool.end();
      process.exit(1);
    });
}
