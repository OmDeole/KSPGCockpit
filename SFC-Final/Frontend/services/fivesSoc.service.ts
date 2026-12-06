import crypto from 'crypto';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import { assertRole, MANAGEMENT_ROLES, VERIFIER_ROLES } from '../middleware/rbac';
import { resolvePhotoUrl } from '../storage/photoStorage';
import * as fivesActionRepo from '../repos/fivesAction.repo';
import * as fivesSocRepo from '../repos/fivesSoc.repo';
import * as kaizenRepo from '../repos/kaizen.repo';
import * as mastersRepo from '../repos/masters.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';
import { resolveMasterLocation } from './masters.service';

const SOC_ALLOWED_TRANSITIONS: Record<string, readonly string[]> = {
  Open: ['In Progress'],
  'In Progress': ['Eliminated'],
  Escalated: ['Eliminated'],
  Eliminated: [],
};

function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Date(Date.now() + days * 86_400_000).toISOString().split('T')[0];
  }
  const utc = Date.UTC(parts[0], parts[1] - 1, parts[2]) + days * 86_400_000;
  return new Date(utc).toISOString().split('T')[0];
}

export async function listSocLogs(filters?: {
  status?: string;
  contaminantType?: string;
  plantId?: string;
  overdue?: boolean;
  search?: string;
}) {
  return fivesSocRepo.listSocLogsWithMeta(filters);
}

export async function getSocLogById(id: string) {
  const soc = await fivesSocRepo.findSocLogById(id);
  if (!soc) throw new NotFoundError('SOC log not found');
  return soc;
}

export async function createSocLog(
  input: {
    dateFound?: string;
    plantId?: string;
    zoneId?: string;
    areaId?: string;
    machineOrArea: string;
    contaminantType: string;
    sourceDescription: string;
    countermeasurePlanned?: string;
    owner?: string;
    targetDate?: string;
    status?: 'Open' | 'In Progress' | 'Escalated' | 'Eliminated';
    photoUrl?: string | null;
  },
  user: AuthenticatedUser
) {
  if (input.status && input.status !== 'Open') {
    throw new ConflictError(
      'New SOC logs must start in Open status; use start abatement and verification transitions.'
    );
  }

  const todayIso = new Date().toISOString().split('T')[0];
  const dateFound = input.dateFound || todayIso;
  const targetDate = input.targetDate || addDaysIso(dateFound, 7);
  const year = Number(dateFound.slice(0, 4)) || new Date().getFullYear();

  const location = await resolveMasterLocation({
    plantId: input.plantId,
    zoneId: input.zoneId,
    areaId: input.areaId,
    area: input.machineOrArea,
  });

  const ownerName =
    input.owner?.trim() || location.areaOwnerName || user.displayLabel;
  const matchedOwner = await mastersRepo.findUserByNameOrLabel(ownerName);
  const actorUserId = user.isServiceAccount ? null : user.id;
  const photoUrl = await resolvePhotoUrl(
    input.photoUrl,
    'fives-soc',
    actorUserId
  );

  return fivesSocRepo.withSocTransaction(async (tx) => {
    const socNo = await nextSequenceNumber('SOC', year, 3, tx);
    return fivesSocRepo.createSocLog(
      {
        id: `soc-${crypto.randomUUID().slice(0, 12)}`,
        socNo,
        dateFound,
        plantId: location.plantId,
        zoneId: location.zoneId,
        areaId: location.areaId,
        machineOrArea: input.machineOrArea.trim(),
        contaminantType: input.contaminantType,
        sourceDescription: input.sourceDescription.trim(),
        countermeasurePlanned: input.countermeasurePlanned?.trim() || '',
        ownerUserId: matchedOwner?.id ?? actorUserId,
        owner: ownerName,
        targetDate,
        status: 'Open',
        photoUrl: photoUrl ?? null,
        createdByUserId: actorUserId,
      },
      tx
    );
  });
}

export async function startSocAbatement(
  id: string,
  input: {
    countermeasurePlanned?: string;
    owner?: string;
    targetDate?: string;
    notes?: string;
    photoUrl?: string | null;
  },
  user: AuthenticatedUser
) {
  const actorUserId = user.isServiceAccount ? null : user.id;
  const photoUrl =
    input.photoUrl !== undefined
      ? await resolvePhotoUrl(input.photoUrl, 'fives-soc', actorUserId)
      : undefined;
  const matchedOwner = input.owner
    ? await mastersRepo.findUserByNameOrLabel(input.owner)
    : null;

  return fivesSocRepo.withSocTransaction(async (tx) => {
    const existing = await fivesSocRepo.findSocLogById(id, tx);
    if (!existing) throw new NotFoundError('SOC log not found');

    if (existing.status !== 'Open') {
      throw new ConflictError(
        `SOC ${existing.socNo} can only move to In Progress from Open (current status: "${existing.status}")`
      );
    }

    const patch: Partial<fivesSocRepo.FiveSSocRow> = {
      status: 'In Progress',
      inProgressAt: new Date(),
    };
    if (input.countermeasurePlanned !== undefined) {
      patch.countermeasurePlanned = input.countermeasurePlanned.trim();
    }
    if (input.owner !== undefined) {
      patch.owner = input.owner.trim();
      patch.ownerUserId = matchedOwner?.id ?? null;
    }
    if (input.targetDate !== undefined) patch.targetDate = input.targetDate;
    if (photoUrl !== undefined) patch.photoUrl = photoUrl;

    const updated = await fivesSocRepo.updateSocLog(id, patch, tx);
    if (!updated) throw new NotFoundError('SOC log not found');
    return updated;
  });
}

export async function verifySocElimination(
  id: string,
  input: {
    eliminatedDate?: string;
    verificationNotes?: string;
    countermeasurePlanned?: string;
    photoUrl?: string | null;
  },
  user: AuthenticatedUser
) {
  assertRole(user, VERIFIER_ROLES, 'verify SOC elimination');

  const actorUserId = user.isServiceAccount ? null : user.id;
  const photoUrl =
    input.photoUrl !== undefined
      ? await resolvePhotoUrl(input.photoUrl, 'fives-soc', actorUserId)
      : undefined;
  const todayIso = new Date().toISOString().split('T')[0];

  return fivesSocRepo.withSocTransaction(async (tx) => {
    const existing = await fivesSocRepo.findSocLogById(id, tx);
    if (!existing) throw new NotFoundError('SOC log not found');

    const allowedNext = SOC_ALLOWED_TRANSITIONS[existing.status] ?? [];
    if (!allowedNext.includes('Eliminated')) {
      throw new ConflictError(
        `Invalid SOC state transition from "${existing.status}" to "Eliminated". Allowed next states: ${allowedNext.join(', ') || 'None'}`
      );
    }

    const effectiveCountermeasure = (
      input.countermeasurePlanned ?? existing.countermeasurePlanned
    ).trim();
    const effectiveNotes = (
      input.verificationNotes ?? existing.verificationNotes
    ).trim();

    if (!effectiveCountermeasure && !effectiveNotes) {
      throw new ValidationError(
        'A documented countermeasure or verification notes are required to verify SOC elimination'
      );
    }

    const updated = await fivesSocRepo.updateSocLog(
      id,
      {
        status: 'Eliminated',
        eliminatedDate: input.eliminatedDate || todayIso,
        countermeasurePlanned: effectiveCountermeasure,
        verifiedByUserId: actorUserId,
        verifiedAt: new Date(),
        verificationNotes: effectiveNotes,
        ...(photoUrl !== undefined ? { photoUrl } : {}),
      },
      tx
    );
    if (!updated) throw new NotFoundError('SOC log not found');
    return updated;
  });
}

export async function escalateOverdueSoc(
  id: string,
  input: {
    targetType: 'CAPA' | 'Kaizen';
    priority?: 'Critical' | 'High' | 'Medium' | 'Low';
    title?: string;
    problemBefore?: string;
    counterMeasureAfter?: string;
    correctiveAction?: string;
    costSave?: number;
    notes?: string;
  },
  user: AuthenticatedUser
) {
  assertRole(user, VERIFIER_ROLES, 'escalate overdue SOC log');

  const actorUserId = user.isServiceAccount ? null : user.id;
  const now = new Date();
  const todayIso = now.toISOString().split('T')[0];
  const year = Number(todayIso.slice(0, 4)) || now.getFullYear();

  return fivesSocRepo.withSocTransaction(async (tx) => {
    const existing = await fivesSocRepo.findSocLogById(id, tx);
    if (!existing) throw new NotFoundError('SOC log not found');

    if (existing.status === 'Eliminated') {
      throw new ConflictError(
        `SOC ${existing.socNo} is already Eliminated and cannot be escalated`
      );
    }

    if (!existing.isOverdue) {
      throw new ConflictError(
        `SOC ${existing.socNo} is not overdue (targetDate: ${existing.targetDate}); only overdue SOC logs can be escalated`,
        { targetDate: existing.targetDate, status: existing.status }
      );
    }

    if (input.targetType === 'CAPA' && existing.linkedCapaId) {
      throw new ConflictError(
        `SOC ${existing.socNo} is already escalated to CAPA ${existing.linkedCapaActionNo || existing.linkedCapaId}`,
        {
          linkedCapaId: existing.linkedCapaId,
          linkedCapaActionNo: existing.linkedCapaActionNo,
        }
      );
    }

    if (input.targetType === 'Kaizen' && existing.linkedKaizenId) {
      throw new ConflictError(
        `SOC ${existing.socNo} is already escalated to Kaizen ${existing.linkedKaizenSrNo || existing.linkedKaizenId}`,
        {
          linkedKaizenId: existing.linkedKaizenId,
          linkedKaizenSrNo: existing.linkedKaizenSrNo,
        }
      );
    }

    let createdCapa: fivesActionRepo.FiveSActionDto | null = null;
    let createdKaizen: kaizenRepo.KaizenDto | null = null;

    if (input.targetType === 'CAPA') {
      const priority =
        input.priority ?? (existing.overdueDays > 7 ? 'Critical' : 'High');
      const sla = await fivesActionRepo.findPrioritySla(priority, tx);
      const actionNo = await nextSequenceNumber('ACT', year, 3, tx);
      const actionId = `act-${crypto.randomUUID().slice(0, 12)}`;
      const matchedOwner = await mastersRepo.findUserByNameOrLabel(
        existing.owner
      );

      createdCapa = await fivesActionRepo.createAction(
        {
          id: actionId,
          actionNo,
          auditId: null,
          auditItemId: null,
          checkpointId: null,
          pillar: '3S',
          findingDescription:
            input.title?.trim() ||
            `[Overdue SOC ${existing.socNo} | +${existing.overdueDays}d] ${existing.contaminantType} at ${existing.machineOrArea}: ${existing.sourceDescription}`,
          rootCause: input.problemBefore?.trim() || existing.sourceDescription,
          correctiveAction:
            input.correctiveAction?.trim() ||
            input.counterMeasureAfter?.trim() ||
            existing.countermeasurePlanned ||
            'Install permanent containment shield/seal and eliminate contamination source.',
          plantId: existing.plantId,
          zoneId: existing.zoneId,
          areaId: existing.areaId,
          area: existing.machineOrArea,
          assignedToUserId: matchedOwner?.id ?? existing.ownerUserId,
          assignedTo: existing.owner,
          slaDueDays: sla.slaDays,
          targetDate: addDaysIso(todayIso, sla.slaDays),
          completedDate: '',
          status: 'Open',
          priority,
          photoBefore: existing.photoUrl || null,
          photoAfter: null,
          linkedKaizenId: '',
          verificationNotes: '',
          createdByUserId: actorUserId,
        },
        tx
      );

      await fivesActionRepo.insertAuditLog(
        {
          id: `audlog-${crypto.randomUUID().slice(0, 12)}`,
          actionId: createdCapa.id,
          eventType: 'CREATED',
          fromStatus: null,
          toStatus: 'Open',
          changedByUserId: actorUserId,
          changedBy: user.displayLabel,
          changedByRole: user.role,
          changes: {
            sourceSocNo: { from: null, to: existing.socNo },
            overdueDays: { from: null, to: existing.overdueDays },
            priority: { from: null, to: priority },
          },
          notes:
            input.notes?.trim() ||
            `Spawned from overdue 3S SOC ${existing.socNo} (${existing.overdueDays} days past target ${existing.targetDate})`,
        },
        tx
      );
    } else {
      const srNo = await nextSequenceNumber('KZ', year, 3, tx);
      const kaizenId = `kz-${crypto.randomUUID().slice(0, 12)}`;
      const isManager = MANAGEMENT_ROLES.includes(user.role);
      const kaizenStatus = isManager ? 'Approved' : 'Pending';
      const location = await resolveMasterLocation({
        plantId: existing.plantId,
        zoneId: existing.zoneId,
        areaId: existing.areaId,
        area: existing.machineOrArea,
      });

      createdKaizen = await kaizenRepo.createKaizen(
        {
          id: kaizenId,
          srNo,
          month: now.toLocaleString('en-US', { month: 'long' }),
          suggestionDate: todayIso,
          title:
            input.title?.trim() ||
            `3S SOC Elimination: ${existing.contaminantType} at ${existing.machineOrArea}`,
          problemBefore:
            input.problemBefore?.trim() || existing.sourceDescription,
          counterMeasureAfter:
            input.counterMeasureAfter?.trim() ||
            existing.countermeasurePlanned ||
            'Permanent engineering source containment and guard retrofit implemented.',
          area: location.areaName || existing.machineOrArea,
          minifactory: '',
          location: location.zoneName || '',
          machine: existing.machineOrArea,
          closingTargetDate: addDaysIso(todayIso, 14),
          implementedDate: '',
          costSave: Math.round(Number(input.costSave) || 0),
          benefits: {
            p: true,
            q: true,
            c: true,
            d: false,
            s: true,
            m: false,
          },
          ideaBy: existing.owner || user.displayLabel,
          implementedBy: existing.owner || user.displayLabel,
          preparedBy: user.fullName,
          approvedBy: kaizenStatus === 'Approved' ? user.displayLabel : '',
          verifiedBy: '',
          status: kaizenStatus,
          classification: 'Kaizen',
          remark:
            input.notes?.trim() ||
            `Escalated from overdue 3S SOC ${existing.socNo} (+${existing.overdueDays}d overdue)`,
          photoBefore: existing.photoUrl || null,
          photoAfter: null,
          result: `Permanent elimination of ${existing.contaminantType} contamination source at ${existing.machineOrArea}.`,
          plantId: existing.plantId,
          areaId: existing.areaId,
          createdByUserId: actorUserId,
        },
        tx
      );
    }

    const escalationType =
      createdCapa && existing.linkedKaizenId
        ? 'CAPA+Kaizen'
        : createdKaizen && existing.linkedCapaId
        ? 'CAPA+Kaizen'
        : input.targetType;

    const updatedSoc = await fivesSocRepo.updateSocLog(
      id,
      {
        status: 'Escalated',
        escalatedAt: now,
        escalatedByUserId: actorUserId,
        escalationType,
        ...(createdCapa ? { linkedCapaId: createdCapa.id } : {}),
        ...(createdKaizen ? { linkedKaizenId: createdKaizen.id } : {}),
      },
      tx
    );

    if (!updatedSoc) throw new NotFoundError('SOC log not found');

    return {
      soc: updatedSoc,
      escalationType: input.targetType,
      createdCapa,
      createdKaizen,
    };
  });
}

export async function updateSocLog(
  id: string,
  updates: {
    dateFound?: string;
    plantId?: string;
    zoneId?: string;
    areaId?: string;
    machineOrArea?: string;
    contaminantType?: string;
    sourceDescription?: string;
    countermeasurePlanned?: string;
    owner?: string;
    targetDate?: string;
    status?: 'Open' | 'In Progress' | 'Escalated' | 'Eliminated';
    eliminatedDate?: string;
    verificationNotes?: string;
    photoUrl?: string | null;
  },
  user: AuthenticatedUser
) {
  // Enforce RBAC BEFORE state-transition check so unauthorized roles always receive 403
  if (updates.status === 'Eliminated') {
    assertRole(user, VERIFIER_ROLES, 'verify SOC elimination');
  }

  const actorUserId = user.isServiceAccount ? null : user.id;
  const photoUrl =
    updates.photoUrl !== undefined
      ? await resolvePhotoUrl(updates.photoUrl, 'fives-soc', actorUserId)
      : undefined;

  const location =
    updates.areaId !== undefined ||
    updates.plantId !== undefined ||
    updates.zoneId !== undefined ||
    updates.machineOrArea !== undefined
      ? await resolveMasterLocation({
          plantId: updates.plantId,
          zoneId: updates.zoneId,
          areaId: updates.areaId,
          area: updates.machineOrArea,
        })
      : null;

  const matchedOwner = updates.owner
    ? await mastersRepo.findUserByNameOrLabel(updates.owner)
    : null;

  return fivesSocRepo.withSocTransaction(async (tx) => {
    const existing = await fivesSocRepo.findSocLogById(id, tx);
    if (!existing) throw new NotFoundError('SOC log not found');

    if (existing.status === 'Eliminated') {
      throw new ConflictError('Eliminated SOC log cannot be modified');
    }

    const isStatusChange =
      updates.status !== undefined && updates.status !== existing.status;

    if (isStatusChange) {
      if (updates.status === 'Escalated') {
        throw new ConflictError(
          'Use POST /api/fives/soc/:id/escalate to escalate an overdue SOC to CAPA or Kaizen'
        );
      }
      const allowedNext = SOC_ALLOWED_TRANSITIONS[existing.status] ?? [];
      if (!allowedNext.includes(updates.status!)) {
        throw new ConflictError(
          `Invalid SOC state transition from "${existing.status}" to "${updates.status}". Allowed next states: ${allowedNext.join(', ') || 'None'}`
        );
      }
    }

    const patch: Partial<fivesSocRepo.FiveSSocRow> = {};
    if (updates.dateFound !== undefined) patch.dateFound = updates.dateFound;
    if (updates.machineOrArea !== undefined) {
      patch.machineOrArea = updates.machineOrArea.trim();
    }
    if (location) {
      if (updates.plantId !== undefined || location.plantId) {
        patch.plantId = location.plantId;
      }
      if (updates.zoneId !== undefined || location.zoneId) {
        patch.zoneId = location.zoneId;
      }
      if (updates.areaId !== undefined || location.areaId) {
        patch.areaId = location.areaId;
      }
    }
    if (updates.contaminantType !== undefined) {
      patch.contaminantType = updates.contaminantType;
    }
    if (updates.sourceDescription !== undefined) {
      patch.sourceDescription = updates.sourceDescription.trim();
    }
    if (updates.countermeasurePlanned !== undefined) {
      patch.countermeasurePlanned = updates.countermeasurePlanned.trim();
    }
    if (updates.owner !== undefined) {
      patch.owner = updates.owner.trim();
      patch.ownerUserId = matchedOwner?.id ?? null;
    }
    if (updates.targetDate !== undefined) patch.targetDate = updates.targetDate;
    if (updates.verificationNotes !== undefined) {
      patch.verificationNotes = updates.verificationNotes.trim();
    }
    if (photoUrl !== undefined) patch.photoUrl = photoUrl;

    if (isStatusChange && updates.status === 'In Progress') {
      patch.status = 'In Progress';
      patch.inProgressAt = new Date();
    } else if (isStatusChange && updates.status === 'Eliminated') {
      const effectiveCountermeasure = (
        updates.countermeasurePlanned ?? existing.countermeasurePlanned
      ).trim();
      const effectiveNotes = (
        updates.verificationNotes ?? existing.verificationNotes
      ).trim();

      if (!effectiveCountermeasure && !effectiveNotes) {
        throw new ValidationError(
          'A documented countermeasure or verification notes are required to verify SOC elimination'
        );
      }

      patch.status = 'Eliminated';
      patch.eliminatedDate =
        updates.eliminatedDate || new Date().toISOString().split('T')[0];
      patch.verifiedByUserId = actorUserId;
      patch.verifiedAt = new Date();
    }

    const updated =
      Object.keys(patch).length > 0
        ? await fivesSocRepo.updateSocLog(id, patch, tx)
        : existing;
    if (!updated) throw new NotFoundError('SOC log not found');
    return updated;
  });
}

export async function deleteSocLog(id: string) {
  const existing = await fivesSocRepo.findSocLogById(id);
  if (!existing) throw new NotFoundError('SOC log not found');
  if (existing.status === 'Eliminated') {
    throw new ConflictError('Eliminated SOC log cannot be deleted');
  }
  const deleted = await fivesSocRepo.deleteSocLog(id);
  if (!deleted) throw new NotFoundError('SOC log not found');
  return deleted;
}
