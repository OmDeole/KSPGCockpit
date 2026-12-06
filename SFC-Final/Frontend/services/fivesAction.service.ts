import crypto from 'crypto';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import { assertRole, MANAGEMENT_ROLES, VERIFIER_ROLES } from '../middleware/rbac';
import { resolvePhotoUrl } from '../storage/photoStorage';
import * as fivesActionRepo from '../repos/fivesAction.repo';
import * as fivesAuditRepo from '../repos/fivesAudit.repo';
import * as kaizenRepo from '../repos/kaizen.repo';
import * as mastersRepo from '../repos/masters.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';
import { resolveMasterLocation } from './masters.service';

const ALLOWED_TRANSITIONS: Record<string, readonly string[]> = {
  Open: ['In Progress'],
  'In Progress': ['Verified Closed'],
  'Verified Closed': [],
};

const TRACKED_AUDIT_FIELDS = [
  'status',
  'priority',
  'slaDueDays',
  'targetDate',
  'completedDate',
  'assignedTo',
  'area',
  'pillar',
  'findingDescription',
  'rootCause',
  'correctiveAction',
  'photoBefore',
  'photoAfter',
  'verificationNotes',
  'linkedKaizenId',
] as const;

function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Date(Date.now() + days * 86_400_000).toISOString().split('T')[0];
  }
  const utc = Date.UTC(parts[0], parts[1] - 1, parts[2]) + days * 86_400_000;
  return new Date(utc).toISOString().split('T')[0];
}

function buildFieldDiff(
  existing: fivesActionRepo.FiveSActionDto,
  patch: Record<string, unknown>
): Record<string, { from: unknown; to: unknown }> {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const field of TRACKED_AUDIT_FIELDS) {
    if (patch[field] === undefined) continue;
    const prevVal = (existing as unknown as Record<string, unknown>)[field] ?? '';
    const nextVal = patch[field] ?? '';
    if (prevVal !== nextVal) {
      changes[field] = { from: prevVal, to: nextVal };
    }
  }
  return changes;
}

export async function listActions(filters?: {
  pillar?: string;
  status?: string;
  priority?: string;
  auditId?: string;
  area?: string;
  overdue?: boolean;
  search?: string;
}) {
  return fivesActionRepo.listActionsWithMeta(filters);
}

export async function getActionById(id: string) {
  const action = await fivesActionRepo.findActionById(id, undefined, true);
  if (!action) throw new NotFoundError('5S CAPA Action item not found');
  return action;
}

export async function getActionAuditTrail(id: string) {
  const existing = await fivesActionRepo.findActionById(id);
  if (!existing) throw new NotFoundError('5S CAPA Action item not found');
  return fivesActionRepo.listAuditLogsByActionId(id);
}

export async function listPrioritySlas() {
  return fivesActionRepo.listPrioritySlas();
}

export async function updatePrioritySla(
  priority: string,
  input: { slaDays: number; escalationDays?: number; description?: string },
  actor: AuthenticatedUser
) {
  return fivesActionRepo.upsertPrioritySla(priority, {
    ...input,
    updatedByUserId: actor.isServiceAccount ? null : actor.id,
  });
}

export async function createAction(
  input: {
    auditId?: string;
    pillar: string;
    findingDescription: string;
    rootCause?: string;
    correctiveAction?: string;
    areaId?: string;
    area?: string;
    assignedTo?: string;
    targetDate?: string;
    completedDate?: string;
    status?: string;
    priority?: string;
    photoBefore?: string | null;
    photoAfter?: string | null;
    linkedKaizenId?: string;
    notes?: string;
  },
  user: AuthenticatedUser
) {
  if (input.status && input.status !== 'Open') {
    throw new ConflictError(
      `New CAPA items must start in "Open" status and progress through Open -> In Progress -> Verified Closed (received "${input.status}")`,
      { requestedStatus: input.status, requiredInitialStatus: 'Open' }
    );
  }

  if (input.auditId) {
    const audit = await fivesAuditRepo.findAuditById(input.auditId);
    if (!audit) {
      throw new ValidationError(
        `Referenced auditId "${input.auditId}" does not exist`
      );
    }
  }

  if (input.linkedKaizenId) {
    const realKaizen = await kaizenRepo.findKaizenById(input.linkedKaizenId);
    if (!realKaizen) {
      throw new ValidationError(
        `Referenced linkedKaizenId "${input.linkedKaizenId}" does not exist`
      );
    }
  }

  const location = await resolveMasterLocation({
    areaId: input.areaId,
    area: input.area || 'Shopfloor',
  });

  const assignedTo = input.assignedTo?.trim() || 'Area Leader';
  const matchedOwner = await mastersRepo.findUserByNameOrLabel(assignedTo);

  const [photoBeforeUrl, photoAfterUrl] = await Promise.all([
    resolvePhotoUrl(input.photoBefore, 'fives-action', user.id),
    resolvePhotoUrl(input.photoAfter, 'fives-action', user.id),
  ]);

  const priority = input.priority || 'High';
  const todayIso = new Date().toISOString().split('T')[0];

  return fivesActionRepo.withActionTransaction(async (tx) => {
    const sla = await fivesActionRepo.findPrioritySla(priority, tx);
    const targetDate = input.targetDate || addDaysIso(todayIso, sla.slaDays);
    const actionNo = await nextSequenceNumber('ACT', new Date().getFullYear(), 3, tx);
    const actionId = `act-${crypto.randomUUID().slice(0, 12)}`;
    const actorUserId = user.isServiceAccount ? null : user.id;

    const created = await fivesActionRepo.createAction(
      {
        id: actionId,
        actionNo,
        auditId: input.auditId ? input.auditId : null,
        pillar: input.pillar,
        findingDescription: input.findingDescription,
        rootCause: input.rootCause || '',
        correctiveAction: input.correctiveAction || '',
        plantId: location.plantId,
        zoneId: location.zoneId,
        areaId: location.areaId,
        area: location.areaName || input.area || 'Shopfloor',
        assignedToUserId: matchedOwner?.id ?? null,
        assignedTo,
        slaDueDays: sla.slaDays,
        targetDate,
        completedDate: '',
        inProgressAt: null,
        verifiedByUserId: null,
        verifiedAt: null,
        verificationNotes: '',
        status: 'Open',
        priority,
        photoBefore: photoBeforeUrl,
        photoAfter: photoAfterUrl,
        linkedKaizenId: input.linkedKaizenId || '',
        createdByUserId: actorUserId,
      },
      tx
    );

    const logEntry = await fivesActionRepo.insertAuditLog(
      {
        id: `audlog-${crypto.randomUUID().slice(0, 12)}`,
        actionId,
        eventType: 'CREATED',
        fromStatus: null,
        toStatus: 'Open',
        changedByUserId: actorUserId,
        changedBy: user.displayLabel,
        changedByRole: user.role,
        changes: {
          status: { from: null, to: 'Open' },
          priority: { from: null, to: priority },
          targetDate: { from: null, to: targetDate },
          slaDueDays: { from: null, to: sla.slaDays },
        },
        notes: input.notes?.trim() || 'CAPA finding registered',
      },
      tx
    );

    return {
      ...created,
      auditTrail: [logEntry],
    };
  });
}

export async function updateAction(
  id: string,
  updates: {
    pillar?: string;
    findingDescription?: string;
    rootCause?: string;
    correctiveAction?: string;
    areaId?: string;
    area?: string;
    assignedTo?: string;
    targetDate?: string;
    completedDate?: string;
    status?: string;
    priority?: string;
    photoBefore?: string | null;
    photoAfter?: string | null;
    linkedKaizenId?: string;
    verificationNotes?: string;
    notes?: string;
  },
  user: AuthenticatedUser
) {
  const existing = await fivesActionRepo.findActionById(id);
  if (!existing) throw new NotFoundError('5S CAPA Action item not found');

  const isStatusChange =
    updates.status !== undefined && updates.status !== existing.status;

  if (isStatusChange) {
    const allowedNext = ALLOWED_TRANSITIONS[existing.status] ?? [];
    if (!allowedNext.includes(updates.status!)) {
      throw new ConflictError(
        `Invalid CAPA state transition from "${existing.status}" to "${updates.status}". Enforced state machine: Open -> In Progress -> Verified Closed.`,
        {
          currentStatus: existing.status,
          requestedStatus: updates.status,
          allowedNextStatuses: allowedNext,
        }
      );
    }
  }

  if (existing.status === 'Verified Closed') {
    throw new ConflictError(
      'Verified Closed CAPA records are immutable and cannot be modified (use /convert-to-kaizen to create a Kaizen)',
      { currentStatus: existing.status }
    );
  }

  if (updates.status === 'Verified Closed') {
    assertRole(user, VERIFIER_ROLES, 'verify closure of 5S CAPA actions');
  }

  const location =
    updates.area !== undefined || updates.areaId !== undefined
      ? await resolveMasterLocation({
          areaId: updates.areaId ?? existing.areaId,
          area: updates.area ?? existing.area,
        })
      : null;

  const matchedOwner =
    updates.assignedTo !== undefined
      ? await mastersRepo.findUserByNameOrLabel(updates.assignedTo)
      : null;

  const [photoBeforeUrl, photoAfterUrl] = await Promise.all([
    updates.photoBefore !== undefined
      ? resolvePhotoUrl(updates.photoBefore, 'fives-action', user.id)
      : Promise.resolve(undefined),
    updates.photoAfter !== undefined
      ? resolvePhotoUrl(updates.photoAfter, 'fives-action', user.id)
      : Promise.resolve(undefined),
  ]);

  if (updates.status === 'Verified Closed') {
    const effectiveCompletedDate = (
      updates.completedDate ??
      existing.completedDate ??
      ''
    ).trim();
    if (!effectiveCompletedDate) {
      throw new ValidationError(
        'Closing a CAPA requires a completion date (completedDate)',
        [
          {
            path: 'completedDate',
            message: 'Completion date is required to verify and close a CAPA',
          },
        ]
      );
    }

    const effectivePhotoAfter =
      photoAfterUrl !== undefined ? photoAfterUrl : existing.photoAfter;
    if (!effectivePhotoAfter) {
      throw new ValidationError(
        'Closing a CAPA requires an "after" photo (photoAfter)',
        [
          {
            path: 'photoAfter',
            message: 'An "after" photo is required to verify and close a CAPA',
          },
        ]
      );
    }
  }

  return fivesActionRepo.withActionTransaction(async (tx) => {
    const current = await fivesActionRepo.findActionById(id, tx);
    if (!current) throw new NotFoundError('5S CAPA Action item not found');

    if (
      updates.linkedKaizenId !== undefined &&
      updates.linkedKaizenId !== ''
    ) {
      const realKaizen = await kaizenRepo.findKaizenById(
        updates.linkedKaizenId,
        tx
      );
      if (!realKaizen) {
        throw new ValidationError(
          `Referenced linkedKaizenId "${updates.linkedKaizenId}" is not a real Kaizen record. Use POST /api/fives/actions/:id/convert-to-kaizen.`
        );
      }
    }

    const patch: Record<string, unknown> = {};
    if (updates.pillar !== undefined) patch.pillar = updates.pillar;
    if (updates.findingDescription !== undefined) {
      patch.findingDescription = updates.findingDescription;
    }
    if (updates.rootCause !== undefined) patch.rootCause = updates.rootCause;
    if (updates.correctiveAction !== undefined) {
      patch.correctiveAction = updates.correctiveAction;
    }
    if (location) {
      patch.plantId = location.plantId;
      patch.zoneId = location.zoneId;
      patch.areaId = location.areaId;
      patch.area = updates.area ?? location.areaName ?? current.area;
    }
    if (updates.assignedTo !== undefined) {
      patch.assignedTo = updates.assignedTo;
      patch.assignedToUserId = matchedOwner?.id ?? null;
    }

    if (updates.priority !== undefined && updates.priority !== current.priority) {
      const sla = await fivesActionRepo.findPrioritySla(updates.priority, tx);
      patch.priority = updates.priority;
      patch.slaDueDays = sla.slaDays;
      if (updates.targetDate === undefined) {
        patch.targetDate = addDaysIso(current.createdAt.slice(0, 10), sla.slaDays);
      }
    } else if (updates.priority !== undefined) {
      patch.priority = updates.priority;
    }

    if (updates.targetDate !== undefined) patch.targetDate = updates.targetDate;
    if (updates.completedDate !== undefined) {
      patch.completedDate = updates.completedDate;
    }
    if (updates.verificationNotes !== undefined) {
      patch.verificationNotes = updates.verificationNotes;
    }
    if (updates.linkedKaizenId !== undefined && updates.linkedKaizenId !== '') {
      patch.linkedKaizenId = updates.linkedKaizenId;
    }
    if (photoBeforeUrl !== undefined) patch.photoBefore = photoBeforeUrl;
    if (photoAfterUrl !== undefined) patch.photoAfter = photoAfterUrl;

    const now = new Date();
    const actorUserId = user.isServiceAccount ? null : user.id;

    if (isStatusChange) {
      patch.status = updates.status;
      if (updates.status === 'In Progress') {
        patch.inProgressAt = now;
      } else if (updates.status === 'Verified Closed') {
        patch.completedDate = (
          updates.completedDate ?? current.completedDate
        ).trim();
        patch.verifiedByUserId = actorUserId;
        patch.verifiedAt = now;
        patch.verificationNotes =
          updates.verificationNotes ?? current.verificationNotes ?? '';
      }
    }

    const diff = buildFieldDiff(current, patch);
    const updated =
      Object.keys(patch).length > 0
        ? await fivesActionRepo.updateAction(id, patch, tx)
        : await fivesActionRepo.findActionById(id, tx, true);

    if (!updated) throw new NotFoundError('5S CAPA Action item not found');

    if (Object.keys(diff).length > 0 || isStatusChange) {
      const eventType =
        isStatusChange && updates.status === 'Verified Closed'
          ? 'VERIFIED_CLOSED'
          : isStatusChange
          ? 'STATUS_CHANGED'
          : 'UPDATED';

      await fivesActionRepo.insertAuditLog(
        {
          id: `audlog-${crypto.randomUUID().slice(0, 12)}`,
          actionId: id,
          eventType,
          fromStatus: current.status,
          toStatus: updated.status,
          changedByUserId: actorUserId,
          changedBy: user.displayLabel,
          changedByRole: user.role,
          changes: diff,
          notes:
            updates.verificationNotes?.trim() ||
            updates.notes?.trim() ||
            (isStatusChange
              ? `Status transitioned from ${current.status} to ${updated.status}`
              : 'CAPA fields updated'),
        },
        tx
      );
    }

    const refreshed = await fivesActionRepo.findActionById(id, tx, true);
    return refreshed ?? updated;
  });
}

export async function startAction(
  id: string,
  input: {
    rootCause?: string;
    correctiveAction?: string;
    assignedTo?: string;
    targetDate?: string;
    notes?: string;
  },
  user: AuthenticatedUser
) {
  return updateAction(
    id,
    {
      ...input,
      status: 'In Progress',
      notes: input.notes || 'Countermeasure execution started',
    },
    user
  );
}

export async function verifyAction(
  id: string,
  input: {
    completedDate?: string;
    photoAfter?: string | null;
    correctiveAction?: string;
    verificationNotes?: string;
  },
  user: AuthenticatedUser
) {
  return updateAction(
    id,
    {
      ...input,
      status: 'Verified Closed',
    },
    user
  );
}

export async function convertToKaizen(
  id: string,
  input: {
    title?: string;
    problemBefore?: string;
    counterMeasureAfter?: string;
    area?: string;
    minifactory?: string;
    location?: string;
    machine?: string;
    costSave?: number;
    benefits?: {
      p?: boolean;
      q?: boolean;
      c?: boolean;
      d?: boolean;
      s?: boolean;
      m?: boolean;
    };
    ideaBy?: string;
    result?: string;
    status?: 'Pending' | 'Approved';
  },
  user: AuthenticatedUser
) {
  const isManager = MANAGEMENT_ROLES.includes(user.role);
  if (input.status === 'Approved' && !isManager) {
    throw new ForbiddenError(
      `Role "${user.role}" cannot directly approve converted Kaizens`
    );
  }

  return fivesActionRepo.withActionTransaction(async (tx) => {
    const existing = await fivesActionRepo.findActionById(id, tx, true);
    if (!existing) throw new NotFoundError('5S CAPA Action item not found');

    if (existing.linkedKaizenId) {
      const alreadyLinked = await kaizenRepo.findKaizenById(
        existing.linkedKaizenId,
        tx
      );
      if (alreadyLinked) {
        throw new ConflictError(
          `CAPA ${existing.actionNo} is already converted and linked to Kaizen ${alreadyLinked.srNo} (${alreadyLinked.id})`,
          {
            linkedKaizenId: alreadyLinked.id,
            linkedKaizenSrNo: alreadyLinked.srNo,
          }
        );
      }
    }

    const location = await resolveMasterLocation({
      areaId: existing.areaId,
      area: input.area || existing.area,
    });

    const today = new Date();
    const suggestionDate = today.toISOString().split('T')[0];
    const year = Number(suggestionDate.slice(0, 4)) || today.getFullYear();
    const srNo = await nextSequenceNumber('KZ', year, 3, tx);
    const kaizenId = `kz-${crypto.randomUUID().slice(0, 12)}`;
    const actorUserId = user.isServiceAccount ? null : user.id;

    const kaizenStatus = input.status ?? (isManager ? 'Approved' : 'Pending');

    const createdKaizen = await kaizenRepo.createKaizen(
      {
        id: kaizenId,
        srNo,
        month: today.toLocaleString('en-US', { month: 'long' }),
        suggestionDate,
        title:
          input.title?.trim() ||
          `5S Kaizen: Fix ${existing.pillar} Abnormality at ${existing.area}`,
        problemBefore:
          input.problemBefore?.trim() ||
          existing.findingDescription +
            (existing.rootCause ? ` | Root Cause: ${existing.rootCause}` : ''),
        counterMeasureAfter:
          input.counterMeasureAfter?.trim() ||
          existing.correctiveAction ||
          'Standardized 5S visual countermeasure implemented.',
        area: input.area?.trim() || existing.area,
        minifactory: input.minifactory || '',
        location: input.location || '',
        machine: input.machine || '',
        closingTargetDate: existing.targetDate,
        implementedDate:
          existing.completedDate ||
          (existing.status === 'Verified Closed' ? suggestionDate : ''),
        costSave: Math.round(Number(input.costSave) || 0),
        benefits: {
          p: input.benefits?.p ?? true,
          q: input.benefits?.q ?? true,
          c: input.benefits?.c ?? true,
          d: input.benefits?.d ?? false,
          s: input.benefits?.s ?? true,
          m: input.benefits?.m ?? false,
        },
        ideaBy: input.ideaBy?.trim() || existing.assignedTo || user.displayLabel,
        implementedBy: existing.assignedTo || user.displayLabel,
        preparedBy: user.fullName,
        approvedBy: kaizenStatus === 'Approved' ? user.displayLabel : '',
        verifiedBy: existing.verifiedBy || '',
        status: kaizenStatus,
        classification: 'Kaizen',
        remark: `Converted from 5S CAPA ${existing.actionNo}`,
        photoBefore: existing.photoBefore || null,
        photoAfter: existing.photoAfter || null,
        result:
          input.result?.trim() ||
          `5S ${existing.pillar} abnormality permanently standardized via ${existing.actionNo}.`,
        plantId: location.plantId ?? existing.plantId,
        areaId: location.areaId ?? existing.areaId,
        createdByUserId: actorUserId,
      },
      tx
    );

    const updatedAction = await fivesActionRepo.updateAction(
      id,
      { linkedKaizenId: createdKaizen.id },
      tx
    );

    await fivesActionRepo.insertAuditLog(
      {
        id: `audlog-${crypto.randomUUID().slice(0, 12)}`,
        actionId: id,
        eventType: 'CONVERTED_TO_KAIZEN',
        fromStatus: existing.status,
        toStatus: existing.status,
        changedByUserId: actorUserId,
        changedBy: user.displayLabel,
        changedByRole: user.role,
        changes: {
          linkedKaizenId: {
            from: existing.linkedKaizenId || null,
            to: createdKaizen.id,
          },
          linkedKaizenSrNo: {
            from: null,
            to: createdKaizen.srNo,
          },
        },
        notes: `Converted 5S CAPA ${existing.actionNo} to real Kaizen ${createdKaizen.srNo} (${createdKaizen.id})`,
      },
      tx
    );

    const refreshedAction =
      (await fivesActionRepo.findActionById(id, tx, true)) ?? updatedAction!;

    return {
      action: refreshedAction,
      kaizen: createdKaizen,
    };
  });
}

export async function deleteAction(id: string) {
  const existing = await fivesActionRepo.findActionById(id);
  if (!existing) throw new NotFoundError('5S CAPA Action item not found');

  if (existing.status === 'Verified Closed') {
    throw new ConflictError('Verified Closed CAPA records cannot be deleted');
  }

  const deleted = await fivesActionRepo.deleteAction(id);
  if (!deleted) throw new NotFoundError('5S CAPA Action item not found');
  return deleted;
}
