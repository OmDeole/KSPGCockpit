import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { config } from '../lib/config';
import { logger } from '../lib/logger';
import { db } from '../db';
import {
  areas,
  checklistTemplate,
  fiveSActionAuditLogs,
  fiveSActions,
  fiveSAuditChecklistItems,
  fiveSAudits,
  fiveSCapaRules,
  fiveSNotifications,
  fiveSPrioritySlas,
  fiveSRedTags,
  fiveSSocLogs,
  fiveSStandards,
  gembaSignoff,
  gembaTemplate,
  impactActions,
  kaizens,
  mediaAssets,
  numberSequences,
  plants,
  ppsrMeetings,
  ppsrReports,
  safetyIncidents,
  users,
  zones,
} from '../db/schema';

export interface BackupSnapshotResult {
  fileName: string;
  filePath: string;
  createdAt: string;
  sizeBytes: number;
  sha256: string;
  tableCounts: Record<string, number>;
}

export async function createFiveSBackupSnapshot(
  outputDir = config.backupDirAbs
): Promise<BackupSnapshotResult> {
  await fs.mkdir(outputDir, { recursive: true });

  const [
    plantRows,
    zoneRows,
    areaRows,
    userRows,
    seqRows,
    mediaRows,
    tplRows,
    capaRuleRows,
    slaRows,
    auditRows,
    auditItemRows,
    redTagRows,
    actionRows,
    actionLogRows,
    socRows,
    gembaTplRows,
    gembaSignoffRows,
    standardsRows,
    notifRows,
    kaizenRows,
    impactRows,
    safetyRows,
    ppsrRows,
    ppsrMtgRows,
  ] = await Promise.all([
    db.select().from(plants),
    db.select().from(zones),
    db.select().from(areas),
    db.select({
      id: users.id,
      employeeCode: users.employeeCode,
      username: users.username,
      fullName: users.fullName,
      displayLabel: users.displayLabel,
      email: users.email,
      role: users.role,
      designation: users.designation,
      department: users.department,
      plantId: users.plantId,
      zoneId: users.zoneId,
      areaId: users.areaId,
      isActive: users.isActive,
      createdAt: users.createdAt,
    }).from(users),
    db.select().from(numberSequences),
    db.select().from(mediaAssets),
    db.select().from(checklistTemplate),
    db.select().from(fiveSCapaRules),
    db.select().from(fiveSPrioritySlas),
    db.select().from(fiveSAudits),
    db.select().from(fiveSAuditChecklistItems),
    db.select().from(fiveSRedTags),
    db.select().from(fiveSActions),
    db.select().from(fiveSActionAuditLogs),
    db.select().from(fiveSSocLogs),
    db.select().from(gembaTemplate),
    db.select().from(gembaSignoff),
    db.select().from(fiveSStandards),
    db.select().from(fiveSNotifications),
    db.select().from(kaizens),
    db.select().from(impactActions),
    db.select().from(safetyIncidents),
    db.select().from(ppsrReports),
    db.select().from(ppsrMeetings),
  ]);

  const createdAt = new Date().toISOString();
  const tables = {
    plants: plantRows,
    zones: zoneRows,
    areas: areaRows,
    users: userRows,
    number_sequences: seqRows,
    media_assets: mediaRows,
    checklist_template: tplRows,
    five_s_capa_rules: capaRuleRows,
    five_s_priority_slas: slaRows,
    five_s_audits: auditRows,
    five_s_audit_checklist_items: auditItemRows,
    five_s_red_tags: redTagRows,
    five_s_actions: actionRows,
    five_s_action_audit_logs: actionLogRows,
    five_s_soc_logs: socRows,
    gemba_template: gembaTplRows,
    gemba_signoff: gembaSignoffRows,
    five_s_standards: standardsRows,
    five_s_notifications: notifRows,
    kaizens: kaizenRows,
    impact_actions: impactRows,
    safety_incidents: safetyRows,
    ppsr_reports: ppsrRows,
    ppsr_meetings: ppsrMtgRows,
  };

  const tableCounts: Record<string, number> = {};
  for (const [name, rows] of Object.entries(tables)) {
    tableCounts[name] = rows.length;
  }

  const payloadString = JSON.stringify(
    {
      schema: 'fives',
      createdAt,
      tableCounts,
      tables,
    },
    null,
    2
  );

  const sha256 = crypto.createHash('sha256').update(payloadString).digest('hex');
  const stamp = createdAt.replace(/[:.]/g, '-');
  const fileName = `fives-backup-${stamp}.json`;
  const filePath = path.join(outputDir, fileName);

  await fs.writeFile(filePath, payloadString, 'utf8');
  await fs.writeFile(`${filePath}.sha256`, `${sha256}  ${fileName}\n`, 'utf8');

  const stat = await fs.stat(filePath);
  logger.info('fives.backup.created', {
    fileName,
    sizeBytes: stat.size,
    sha256,
  });

  return {
    fileName,
    filePath,
    createdAt,
    sizeBytes: stat.size,
    sha256,
    tableCounts,
  };
}

export async function listBackupSnapshots(outputDir = config.backupDirAbs) {
  try {
    const entries = await fs.readdir(outputDir, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && e.name.endsWith('.json'))
      .map((e) => e.name)
      .sort((a, b) => b.localeCompare(a));

    const results = await Promise.all(
      files.slice(0, 20).map(async (fileName) => {
        const stat = await fs.stat(path.join(outputDir, fileName));
        return {
          fileName,
          sizeBytes: stat.size,
          createdAt: stat.mtime.toISOString(),
        };
      })
    );
    return results;
  } catch {
    return [];
  }
}
