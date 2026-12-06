import crypto from 'crypto';
import type { UserRole } from '../db/schema';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import { ADMIN_ROLES } from '../middleware/rbac';
import { resolvePhotoUrl } from '../storage/photoStorage';
import * as capaRuleRepo from '../repos/capaRule.repo';
import * as templateRepo from '../repos/checklistTemplate.repo';
import * as fivesActionRepo from '../repos/fivesAction.repo';
import * as fivesAuditRepo from '../repos/fivesAudit.repo';
import * as mastersRepo from '../repos/masters.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';
import { resolveCapaRuleForFinding } from './capaRule.service';
import {
  computeFiveSScores,
  type ChecklistScoreItem,
  type FiveSPillar,
} from './fivesChecklist';
import { resolveMasterLocation } from './masters.service';

export interface SubmittedChecklistInputItem {
  id: string;
  pillar?: FiveSPillar;
  checkpoint?: string;
  criteria?: string;
  standard?: string;
  score: number;
  findingNotes?: string;
  photoUrl?: string | null;
}

function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    const dt = new Date(Date.now() + days * 86_400_000);
    return dt.toISOString().split('T')[0];
  }
  const utc = Date.UTC(parts[0], parts[1] - 1, parts[2]) + days * 86_400_000;
  return new Date(utc).toISOString().split('T')[0];
}

function validateAndNormalizeChecklist(
  submitted: SubmittedChecklistInputItem[],
  templates: templateRepo.ChecklistTemplateDto[]
): Array<{
  template: templateRepo.ChecklistTemplateDto;
  score: number;
  findingNotes: string;
  rawPhotoUrl?: string | null;
}> {
  if (templates.length === 0) {
    throw new ValidationError('No active 5S checklist template items are configured');
  }

  const templateMap = new Map(templates.map((t) => [t.id, t]));
  const submittedMap = new Map<string, SubmittedChecklistInputItem>();
  const duplicates: string[] = [];
  const unknown: string[] = [];

  for (const item of submitted) {
    if (submittedMap.has(item.id)) {
      duplicates.push(item.id);
    } else if (!templateMap.has(item.id)) {
      unknown.push(item.id);
    } else {
      submittedMap.set(item.id, item);
    }
  }

  if (duplicates.length > 0 || unknown.length > 0) {
    throw new ValidationError('Invalid checklist checkpoint submission', {
      duplicateCheckpointIds: duplicates,
      unknownOrInactiveCheckpointIds: unknown,
    });
  }

  const missingIds = templates
    .filter((t) => !submittedMap.has(t.id))
    .map((t) => t.id);

  if (missingIds.length > 0) {
    throw new ValidationError(
      `All ${templates.length} active checklist checkpoints must be scored`,
      { missingCheckpointIds: missingIds }
    );
  }

  // Always order and populate authoritative text/pillar/weight from checklist_template
  return templates.map((template) => {
    const sub = submittedMap.get(template.id)!;
    return {
      template,
      score: sub.score,
      findingNotes: sub.findingNotes?.trim() ?? '',
      rawPhotoUrl: sub.photoUrl,
    };
  });
}

async function buildAutoCapasForFindings(params: {
  tx: fivesAuditRepo.AuditTx;
  auditId: string;
  auditDate: string;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  areaName: string;
  areaOwnerName: string;
  fallbackAssigneeLabel: string;
  photoBeforeUrl: string | null;
  createdByUserId: string | null;
  lowScoreItems: Array<{
    auditItemId: string;
    checkpointId: string;
    pillar: string;
    checkpoint: string;
    criteria: string;
    standard: string;
    score: number;
    findingNotes: string;
    photoUrl: string | null;
  }>;
}) {
  if (params.lowScoreItems.length === 0) return [];

  const capaRules = await capaRuleRepo.listCapaRules(false, params.tx);
  const roleAssigneeCache = new Map<
    UserRole,
    { id: string | null; label: string }
  >();

  const resolveAssigneeForRole = async (role: UserRole) => {
    const cached = roleAssigneeCache.get(role);
    if (cached) return cached;

    const matched = await mastersRepo.findPreferredAssigneeByRole(
      role,
      { areaId: params.areaId, plantId: params.plantId },
      params.tx
    );
    const resolved = matched
      ? { id: matched.id, label: matched.displayLabel }
      : {
          id: null,
          label: params.areaOwnerName || params.fallbackAssigneeLabel,
        };
    roleAssigneeCache.set(role, resolved);
    return resolved;
  };

  const parsedYear = Number(params.auditDate.slice(0, 4));
  const seqYear =
    Number.isFinite(parsedYear) && parsedYear >= 2000
      ? parsedYear
      : new Date().getFullYear();

  const capaRows = [];
  for (const item of params.lowScoreItems) {
    const pillarCode = item.pillar.slice(0, 2).toUpperCase();
    const rule = resolveCapaRuleForFinding(capaRules, item.score, pillarCode);
    const assignee = await resolveAssigneeForRole(rule.defaultAssigneeRole);
    const actionNo = await nextSequenceNumber('ACT', seqYear, 3, params.tx);
    const targetDate = addDaysIso(params.auditDate, rule.dueDays);

    const findingText = item.findingNotes
      ? `[${item.checkpoint}] (Score ${item.score}/5) ${item.findingNotes}`
      : `[${item.checkpoint}] (Score ${item.score}/5) Failed standard: ${item.criteria}`;

    capaRows.push({
      id: `act-${crypto.randomUUID().slice(0, 12)}`,
      actionNo,
      auditId: params.auditId,
      auditItemId: item.auditItemId,
      checkpointId: item.checkpointId,
      pillar: pillarCode,
      findingDescription: findingText,
      rootCause: '',
      correctiveAction: `Restore 5S standard: ${item.standard}`,
      plantId: params.plantId,
      zoneId: params.zoneId,
      areaId: params.areaId,
      area: params.areaName,
      assignedToUserId: assignee.id,
      assignedTo: assignee.label,
      slaDueDays: rule.dueDays,
      targetDate,
      completedDate: '',
      verifiedByUserId: null,
      status: 'Open',
      priority: rule.priority,
      photoBefore: item.photoUrl || params.photoBeforeUrl || null,
      photoAfter: null,
      linkedKaizenId: '',
      createdByUserId: params.createdByUserId,
    });
  }

  return capaRows;
}

export async function listAudits(filters?: fivesAuditRepo.AuditListFilters) {
  return fivesAuditRepo.listAudits(filters);
}

export async function getAuditById(id: string) {
  const audit = await fivesAuditRepo.findAuditById(id);
  if (!audit) throw new NotFoundError('5S Audit not found');
  return audit;
}

export async function createAudit(
  input: {
    auditDate?: string;
    areaId?: string;
    zoneId?: string;
    plantId?: string;
    area: string;
    plantZone?: string;
    auditor?: string;
    shift?: string;
    auditType?: string;
    remarks?: string;
    strengths?: string[];
    opportunities?: string[];
    checklist: SubmittedChecklistInputItem[];
    photoBefore?: string | null;
    photoAfter?: string | null;
  },
  user: AuthenticatedUser
) {
  const location = await resolveMasterLocation({
    plantId: input.plantId,
    zoneId: input.zoneId,
    areaId: input.areaId,
    area: input.area,
    plantZone: input.plantZone,
  });

  // Pre-validate against active template before writing any uploaded photos to disk
  const activeTemplateCheck = await templateRepo.listTemplates({
    includeInactive: false,
  });
  validateAndNormalizeChecklist(input.checklist, activeTemplateCheck);

  const auditorLabel = input.auditor?.trim() || user.displayLabel;
  const matchedAuditor = await mastersRepo.findUserByNameOrLabel(auditorLabel);

  const [photoBeforeUrl, photoAfterUrl] = await Promise.all([
    resolvePhotoUrl(input.photoBefore, 'fives-audit', user.id),
    resolvePhotoUrl(input.photoAfter, 'fives-audit', user.id),
  ]);

  const itemPhotoUrlMap = new Map<string, string | null>();
  await Promise.all(
    input.checklist.map(async (item) => {
      itemPhotoUrlMap.set(
        item.id,
        await resolvePhotoUrl(item.photoUrl, 'fives-audit', user.id)
      );
    })
  );

  const created = await fivesAuditRepo.withAuditTransaction(async (tx) => {
    const activeTemplates = await templateRepo.listTemplates(
      { includeInactive: false },
      tx
    );
    const normalized = validateAndNormalizeChecklist(
      input.checklist,
      activeTemplates
    );

    const scoreItems: ChecklistScoreItem[] = normalized.map(
      ({ template, score, findingNotes }) => ({
        id: template.id,
        pillar: template.pillar as FiveSPillar,
        checkpoint: template.checkpoint,
        criteria: template.criteria,
        standard: template.standard,
        weight: template.weight,
        score,
        findingNotes,
        photoUrl: itemPhotoUrlMap.get(template.id) ?? null,
      })
    );

    // Authoritative server-side scoring (client totals/grades are never trusted)
    const computed = computeFiveSScores({ checklist: scoreItems });

    const auditId = `fs-${crypto.randomUUID().slice(0, 12)}`;
    const auditDate = input.auditDate || new Date().toISOString().split('T')[0];
    const parsedYear = Number(auditDate.slice(0, 4));
    const seqYear =
      Number.isFinite(parsedYear) && parsedYear >= 2000
        ? parsedYear
        : new Date().getFullYear();
    const auditNo = await nextSequenceNumber('FS', seqYear, 3, tx);

    const checklistRows = normalized.map(({ template, score, findingNotes }, idx) => ({
      id: `${auditId}-${template.id}`,
      auditId,
      templateId: template.id,
      checkpointId: template.id,
      sortOrder: template.sortOrder ?? idx + 1,
      pillar: template.pillar,
      checkpoint: template.checkpoint,
      criteria: template.criteria,
      standard: template.standard,
      weight: template.weight,
      score,
      findingNotes,
      photoUrl: itemPhotoUrlMap.get(template.id) ?? null,
    }));

    const resolvedAreaName = location.areaName || input.area;
    const createdByUserId = user.isServiceAccount ? null : user.id;

    const lowScoreItems = checklistRows
      .filter((row) => row.score <= 2)
      .map((row) => ({
        auditItemId: row.id,
        checkpointId: row.checkpointId,
        pillar: row.pillar,
        checkpoint: row.checkpoint,
        criteria: row.criteria,
        standard: row.standard,
        score: row.score,
        findingNotes: row.findingNotes,
        photoUrl: row.photoUrl,
      }));

    const capaRows = await buildAutoCapasForFindings({
      tx,
      auditId,
      auditDate,
      plantId: location.plantId,
      zoneId: location.zoneId,
      areaId: location.areaId,
      areaName: resolvedAreaName,
      areaOwnerName: location.areaOwnerName,
      fallbackAssigneeLabel: auditorLabel,
      photoBeforeUrl,
      createdByUserId,
      lowScoreItems,
    });

    const createdAudit = await fivesAuditRepo.insertAuditWithItemsAndCapas(
      {
        id: auditId,
        auditNo,
        auditDate,
        plantId: location.plantId,
        zoneId: location.zoneId,
        areaId: location.areaId,
        area: resolvedAreaName,
        plantZone: input.plantZone || location.zoneName || 'Plant 1 - Production',
        auditorUserId: matchedAuditor?.id ?? (user.isServiceAccount ? null : user.id),
        auditor: auditorLabel,
        shift: input.shift || 'Shift 1',
        auditType: input.auditType || 'Weekly Area Audit',
        sortScore: computed.sortScore,
        setInOrderScore: computed.setInOrderScore,
        shineScore: computed.shineScore,
        standardizeScore: computed.standardizeScore,
        sustainScore: computed.sustainScore,
        totalScore: computed.totalScore,
        grade: computed.grade,
        status: computed.status,
        reviewStatus: 'Submitted',
        isLocked: false,
        reviewedByUserId: null,
        reviewedBy: '',
        reviewedAt: null,
        lockedByUserId: null,
        lockedAt: null,
        reviewNotes: '',
        remarks: input.remarks || '',
        strengths: input.strengths ?? [
          'Team demonstrated good discipline and visual adherence.',
        ],
        opportunities: input.opportunities ?? [
          'Continue addressing hard-to-reach dust areas.',
        ],
        photoBefore: photoBeforeUrl,
        photoAfter: photoAfterUrl,
        createdByUserId,
      },
      checklistRows,
      capaRows,
      tx
    );

    if (capaRows.length > 0) {
      await fivesActionRepo.insertAuditLogs(
        capaRows.map((c) => ({
          id: `audlog-${crypto.randomUUID().slice(0, 12)}`,
          actionId: c.id,
          eventType: 'CREATED',
          fromStatus: null,
          toStatus: 'Open',
          changedByUserId: createdByUserId,
          changedBy: user.displayLabel,
          changedByRole: user.role,
          changes: {
            priority: { from: null, to: c.priority },
            targetDate: { from: null, to: c.targetDate },
            slaDueDays: { from: null, to: c.slaDueDays },
          },
          notes: `Auto-generated from 5S Audit ${auditNo}`,
        })),
        tx
      );
    }

    return createdAudit;
  });

  return {
    ...created,
    linkedCapas: created.actionItems,
  };
}

export async function updateAudit(
  id: string,
  updates: {
    auditDate?: string;
    areaId?: string;
    zoneId?: string;
    plantId?: string;
    area?: string;
    plantZone?: string;
    auditor?: string;
    shift?: string;
    auditType?: string;
    remarks?: string;
    strengths?: string[];
    opportunities?: string[];
    checklist?: SubmittedChecklistInputItem[];
    photoBefore?: string | null;
    photoAfter?: string | null;
  },
  user: AuthenticatedUser
) {
  const existing = await fivesAuditRepo.findAuditById(id);
  if (!existing) throw new NotFoundError('5S Audit not found');

  if (
    existing.isLocked ||
    existing.reviewStatus === 'Locked' ||
    existing.reviewStatus === 'Reviewed'
  ) {
    throw new ConflictError(
      'This 5S audit has been reviewed and locked and cannot be edited',
      {
        auditId: id,
        reviewStatus: existing.reviewStatus,
        isLocked: existing.isLocked,
      }
    );
  }

  const isAdmin = ADMIN_ROLES.includes(user.role);
  const isOwner =
    existing.createdByUserId === user.id || existing.auditorUserId === user.id;
  if (!isAdmin && !isOwner) {
    throw new ForbiddenError(
      'Auditors can only edit unlocked 5S audits that they created'
    );
  }

  const location =
    updates.area || updates.areaId || updates.zoneId || updates.plantId
      ? await resolveMasterLocation({
          plantId: updates.plantId ?? existing.plantId,
          zoneId: updates.zoneId ?? existing.zoneId,
          areaId: updates.areaId ?? existing.areaId,
          area: updates.area ?? existing.area,
          plantZone: updates.plantZone ?? existing.plantZone,
        })
      : null;

  const [photoBeforeUrl, photoAfterUrl] = await Promise.all([
    updates.photoBefore !== undefined
      ? resolvePhotoUrl(updates.photoBefore, 'fives-audit', user.id)
      : Promise.resolve(undefined),
    updates.photoAfter !== undefined
      ? resolvePhotoUrl(updates.photoAfter, 'fives-audit', user.id)
      : Promise.resolve(undefined),
  ]);

  const itemPhotoUrlMap = new Map<string, string | null>();
  if (updates.checklist) {
    await Promise.all(
      updates.checklist.map(async (item) => {
        itemPhotoUrlMap.set(
          item.id,
          await resolvePhotoUrl(item.photoUrl, 'fives-audit', user.id)
        );
      })
    );
  }

  return fivesAuditRepo.withAuditTransaction(async (tx) => {
    const current = await fivesAuditRepo.findAuditById(id, tx);
    if (!current) throw new NotFoundError('5S Audit not found');
    if (
      current.isLocked ||
      current.reviewStatus === 'Locked' ||
      current.reviewStatus === 'Reviewed'
    ) {
      throw new ConflictError(
        'This 5S audit has been reviewed and locked and cannot be edited'
      );
    }

    const patch: Record<string, unknown> = {};
    if (updates.auditDate !== undefined) patch.auditDate = updates.auditDate;
    if (location) {
      patch.plantId = location.plantId;
      patch.zoneId = location.zoneId;
      patch.areaId = location.areaId;
      patch.area = location.areaName || updates.area || current.area;
      patch.plantZone = updates.plantZone ?? location.zoneName ?? current.plantZone;
    } else if (updates.plantZone !== undefined) {
      patch.plantZone = updates.plantZone;
    }
    if (updates.auditor !== undefined) patch.auditor = updates.auditor;
    if (updates.shift !== undefined) patch.shift = updates.shift;
    if (updates.auditType !== undefined) patch.auditType = updates.auditType;
    if (updates.remarks !== undefined) patch.remarks = updates.remarks;
    if (updates.strengths !== undefined) patch.strengths = updates.strengths;
    if (updates.opportunities !== undefined) patch.opportunities = updates.opportunities;
    if (photoBeforeUrl !== undefined) patch.photoBefore = photoBeforeUrl;
    if (photoAfterUrl !== undefined) patch.photoAfter = photoAfterUrl;

    let checklistRows:
      | Array<{
          id: string;
          auditId: string;
          templateId: string;
          checkpointId: string;
          sortOrder: number;
          pillar: string;
          checkpoint: string;
          criteria: string;
          standard: string;
          weight: number;
          score: number;
          findingNotes: string;
          photoUrl: string | null;
        }>
      | undefined;

    let newCapas: Array<Parameters<typeof fivesAuditRepo.insertAuditWithItemsAndCapas>[2][number]> =
      [];

    if (updates.checklist) {
      const activeTemplates = await templateRepo.listTemplates(
        { includeInactive: false },
        tx
      );
      const normalized = validateAndNormalizeChecklist(
        updates.checklist,
        activeTemplates
      );

      const scoreItems: ChecklistScoreItem[] = normalized.map(
        ({ template, score, findingNotes }) => ({
          id: template.id,
          pillar: template.pillar as FiveSPillar,
          checkpoint: template.checkpoint,
          criteria: template.criteria,
          standard: template.standard,
          weight: template.weight,
          score,
          findingNotes,
          photoUrl: itemPhotoUrlMap.get(template.id) ?? null,
        })
      );

      const computed = computeFiveSScores({ checklist: scoreItems });
      patch.sortScore = computed.sortScore;
      patch.setInOrderScore = computed.setInOrderScore;
      patch.shineScore = computed.shineScore;
      patch.standardizeScore = computed.standardizeScore;
      patch.sustainScore = computed.sustainScore;
      patch.totalScore = computed.totalScore;
      patch.grade = computed.grade;
      patch.status = computed.status;

      checklistRows = normalized.map(({ template, score, findingNotes }, idx) => ({
        id: `${id}-${template.id}`,
        auditId: id,
        templateId: template.id,
        checkpointId: template.id,
        sortOrder: template.sortOrder ?? idx + 1,
        pillar: template.pillar,
        checkpoint: template.checkpoint,
        criteria: template.criteria,
        standard: template.standard,
        weight: template.weight,
        score,
        findingNotes,
        photoUrl: itemPhotoUrlMap.get(template.id) ?? null,
      }));

      const existingActions = await fivesAuditRepo.findLinkedActionsByAuditId(id, tx);
      const coveredCheckpoints = new Set(
        existingActions
          .map((a) => a.checkpointId)
          .filter((cid): cid is string => Boolean(cid))
      );

      const newlyLowItems = checklistRows
        .filter((row) => row.score <= 2 && !coveredCheckpoints.has(row.checkpointId))
        .map((row) => ({
          auditItemId: row.id,
          checkpointId: row.checkpointId,
          pillar: row.pillar,
          checkpoint: row.checkpoint,
          criteria: row.criteria,
          standard: row.standard,
          score: row.score,
          findingNotes: row.findingNotes,
          photoUrl: row.photoUrl,
        }));

      newCapas = await buildAutoCapasForFindings({
        tx,
        auditId: id,
        auditDate: (patch.auditDate as string) || current.auditDate,
        plantId: (patch.plantId as string | null) ?? current.plantId,
        zoneId: (patch.zoneId as string | null) ?? current.zoneId,
        areaId: (patch.areaId as string | null) ?? current.areaId,
        areaName: (patch.area as string) || current.area,
        areaOwnerName: location?.areaOwnerName || '',
        fallbackAssigneeLabel: (patch.auditor as string) || current.auditor,
        photoBeforeUrl:
          (patch.photoBefore as string | null | undefined) ??
          (current.photoBefore || null),
        createdByUserId: user.isServiceAccount ? null : user.id,
        lowScoreItems: newlyLowItems,
      });
    }

    const updated = await fivesAuditRepo.updateAuditHeaderAndChecklist(
      id,
      patch,
      checklistRows,
      newCapas,
      tx
    );
    if (!updated) throw new NotFoundError('5S Audit not found');

    if (newCapas.length > 0) {
      await fivesActionRepo.insertAuditLogs(
        newCapas.map((c) => ({
          id: `audlog-${crypto.randomUUID().slice(0, 12)}`,
          actionId: c.id,
          eventType: 'CREATED',
          fromStatus: null,
          toStatus: 'Open',
          changedByUserId: user.isServiceAccount ? null : user.id,
          changedBy: user.displayLabel,
          changedByRole: user.role,
          changes: {
            priority: { from: null, to: c.priority },
            targetDate: { from: null, to: c.targetDate },
            slaDueDays: { from: null, to: c.slaDueDays },
          },
          notes: `Auto-generated during update of 5S Audit ${current.auditNo}`,
        })),
        tx
      );
    }

    return updated;
  });
}

export async function reviewAudit(
  id: string,
  input: { reviewNotes?: string; lock?: boolean },
  user: AuthenticatedUser
) {
  return fivesAuditRepo.withAuditTransaction(async (tx) => {
    const existing = await fivesAuditRepo.findAuditById(id, tx);
    if (!existing) throw new NotFoundError('5S Audit not found');

    if (existing.isLocked || existing.reviewStatus === 'Locked') {
      throw new ConflictError('5S Audit is already reviewed and locked', {
        auditId: id,
        reviewedBy: existing.reviewedBy,
        reviewedAt: existing.reviewedAt,
      });
    }

    const shouldLock = input.lock !== false;
    const now = new Date();
    const actorUserId = user.isServiceAccount ? null : user.id;

    const updated = await fivesAuditRepo.reviewAndLockAudit(
      id,
      {
        reviewStatus: shouldLock ? 'Locked' : 'Reviewed',
        isLocked: shouldLock,
        reviewedByUserId: actorUserId,
        reviewedBy: user.displayLabel,
        reviewedAt: now,
        lockedByUserId: shouldLock ? actorUserId : null,
        lockedAt: shouldLock ? now : null,
        reviewNotes: input.reviewNotes?.trim() || '',
      },
      tx
    );

    if (!updated) throw new NotFoundError('5S Audit not found');
    return updated;
  });
}

export async function deleteAudit(id: string) {
  return fivesAuditRepo.withAuditTransaction(async (tx) => {
    const existing = await fivesAuditRepo.findAuditById(id, tx);
    if (!existing) throw new NotFoundError('5S Audit not found');

    if (
      existing.isLocked ||
      existing.reviewStatus === 'Locked' ||
      existing.reviewStatus === 'Reviewed'
    ) {
      throw new ConflictError(
        'Locked or reviewed 5S audits cannot be deleted',
        {
          auditId: id,
          reviewStatus: existing.reviewStatus,
          isLocked: existing.isLocked,
        }
      );
    }

    const linkedActions = await fivesAuditRepo.findLinkedActionsByAuditId(id, tx);
    const activeOrClosed = linkedActions.filter((a) => a.status !== 'Open');
    if (activeOrClosed.length > 0) {
      throw new ConflictError(
        'Cannot delete audit with In Progress or Verified Closed CAPA actions',
        {
          blockingActionNos: activeOrClosed.map((a) => a.actionNo),
        }
      );
    }

    const removed = await fivesAuditRepo.deleteAuditAndOpenCapas(id, tx);
    if (!removed) throw new NotFoundError('5S Audit not found');
    return existing;
  });
}
