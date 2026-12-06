import crypto from 'crypto';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import { assertRole, MANAGEMENT_ROLES } from '../middleware/rbac';
import { resolvePhotoUrl } from '../storage/photoStorage';
import * as fivesAuditRepo from '../repos/fivesAudit.repo';
import * as fivesRedTagRepo from '../repos/fivesRedTag.repo';
import * as mastersRepo from '../repos/masters.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';
import { resolveMasterLocation } from './masters.service';

const RED_TAG_TRANSITIONS: Record<string, readonly string[]> = {
  Tagged: ['In Holding Area'],
  'In Holding Area': ['Approved for Disposal'],
  'Approved for Disposal': ['Disposed / Closed'],
  'Disposed / Closed': [],
};

export const CANONICAL_RED_TAG_CATEGORIES = [
  'Raw Material',
  'WIP',
  'Tool / Jig / Fixture',
  'Machine Spare',
  'Defective Part',
  'Packaging / Pallet',
  'Documentation / Furniture',
] as const;

export const CANONICAL_RED_TAG_REASONS = [
  'Defective / Damaged',
  'Obsolete / Expired',
  'Surplus / Excess Stock',
  'Unidentified',
  'No longer in use',
  'Scrap',
] as const;

export const CANONICAL_RED_TAG_ACTIONS = [
  'Scrap',
  'Return to Supplier',
  'Relocate to Red Tag Area',
  'Transfer to other Dept',
  'Sell / Salvage',
  'Repair / Re-machine',
] as const;

function normalizeRedTagCategory(input?: string): string {
  const raw = (input || '').trim();
  const lower = raw.toLowerCase();
  if (!lower) return 'Tool / Jig / Fixture';
  if (lower.includes('raw') || lower === 'material') return 'Raw Material';
  if (lower.includes('wip') || lower.includes('suspect')) return 'WIP';
  if (lower.includes('tool') || lower.includes('jig') || lower.includes('fixture') || lower === 'machine') {
    return 'Tool / Jig / Fixture';
  }
  if (lower.includes('spare')) return 'Machine Spare';
  if (lower.includes('defect') || lower.includes('reject')) return 'Defective Part';
  if (lower.includes('packag') || lower.includes('pallet')) return 'Packaging / Pallet';
  if (lower.includes('doc') || lower.includes('furn')) return 'Documentation / Furniture';
  return CANONICAL_RED_TAG_CATEGORIES.includes(raw as any)
    ? raw
    : 'Tool / Jig / Fixture';
}

function normalizeActionRecommended(input?: string): string {
  const raw = (input || '').trim();
  const lower = raw.toLowerCase();
  if (!lower) return 'Relocate to Red Tag Area';
  if (lower.includes('scrap')) return 'Scrap';
  if (lower.includes('return') || lower.includes('supplier')) return 'Return to Supplier';
  if (lower.includes('transfer')) return 'Transfer to other Dept';
  if (lower.includes('sell') || lower.includes('salvage')) return 'Sell / Salvage';
  if (lower.includes('repair') || lower.includes('re-machine') || lower.includes('rework')) {
    return 'Repair / Re-machine';
  }
  return CANONICAL_RED_TAG_ACTIONS.includes(raw as any)
    ? raw
    : 'Relocate to Red Tag Area';
}

function normalizeStatus(rawStatus?: string): string {
  const trimmed = (rawStatus || '').trim();
  if (!trimmed) return 'Tagged';
  if (trimmed === 'Holding' || trimmed === 'In Holding') return 'In Holding Area';
  if (trimmed === 'Disposed') return 'Disposed / Closed';
  return trimmed;
}

export async function listRedTags(filters?: {
  status?: string;
  category?: string;
  areaId?: string;
  overdue?: boolean;
  sourceRedFlagId?: string;
  auditId?: string;
  search?: string;
}) {
  const normalizedFilters = filters
    ? {
        ...filters,
        status:
          filters.status && filters.status !== 'ALL'
            ? normalizeStatus(filters.status)
            : filters.status,
      }
    : undefined;
  return fivesRedTagRepo.listRedTagsWithMeta(normalizedFilters);
}

export async function getRedTagById(id: string) {
  const tag = await fivesRedTagRepo.findRedTagById(id);
  if (!tag) throw new NotFoundError('Red Tag not found');
  return tag;
}

export async function createRedTag(
  input: {
    dateTagged?: string;
    taggedDate?: string;
    taggedBy?: string;
    itemDescription: string;
    category?: string;
    itemCategory?: string;
    category5M?: string;
    redFlagType?: string;
    quantity?: string | number;
    unit?: string;
    areaId?: string;
    zoneId?: string;
    plantId?: string;
    areaFound?: string;
    area?: string;
    location?: string;
    locationFound?: string;
    holdingLocation?: string;
    plantName?: string;
    stationName?: string;
    reason?: string;
    reasonForTagging?: string;
    estimatedValueInr?: number;
    actionRecommended?: string;
    proposedDisposal?: string;
    dispositionDeadline?: string;
    disposalDeadline?: string;
    dispositionApprovedBy?: string;
    disposedDate?: string;
    dispositionNotes?: string;
    status?: string;
    photoUrl?: string | null;
    auditId?: string;
    sourceRedFlagId?: string;
    sourceRedFlagNo?: string;
  },
  user: AuthenticatedUser
) {
  const normalizedStatus = normalizeStatus(input.status);
  if (normalizedStatus !== 'Tagged') {
    throw new ConflictError(
      `New Red Tags must start in "Tagged" status and follow Tagged -> In Holding Area -> Approved for Disposal -> Disposed / Closed (received "${normalizedStatus}")`,
      { requestedStatus: normalizedStatus, requiredInitialStatus: 'Tagged' }
    );
  }

  // Idempotent lookup when linked from a Red Flag
  if (input.sourceRedFlagId || input.sourceRedFlagNo) {
    const existingByRf = await fivesRedTagRepo.findRedTagBySourceRedFlag(
      input.sourceRedFlagId,
      input.sourceRedFlagNo
    );
    if (existingByRf) {
      return existingByRf;
    }
  }

  if (input.auditId) {
    const audit = await fivesAuditRepo.findAuditById(input.auditId);
    if (!audit) {
      throw new ValidationError(
        `Referenced auditId "${input.auditId}" does not exist`
      );
    }
  }

  const rawArea =
    input.areaFound ||
    input.area ||
    input.locationFound ||
    input.location ||
    input.holdingLocation ||
    '';

  const location = await resolveMasterLocation({
    plantId: input.plantId,
    zoneId: input.zoneId,
    areaId: input.areaId,
    area: rawArea,
  });

  const taggedBy = input.taggedBy?.trim() || user.displayLabel;
  const matchedTagger = await mastersRepo.findUserByNameOrLabel(taggedBy);

  const quantityStr =
    typeof input.quantity === 'number'
      ? `${input.quantity}${input.unit ? ` ${input.unit}` : ' pcs'}`
      : input.quantity?.trim() || '1 pc';

  const photoUrl = await resolvePhotoUrl(
    input.photoUrl,
    'fives-redtag',
    user.isServiceAccount ? null : user.id
  );

  const dateTagged =
    input.dateTagged || input.taggedDate || new Date().toISOString().split('T')[0];
  const parsedYear = Number(dateTagged.slice(0, 4));
  const year =
    Number.isFinite(parsedYear) && parsedYear >= 2000
      ? parsedYear
      : new Date().getFullYear();

  const dispositionDeadline =
    input.dispositionDeadline ||
    input.disposalDeadline ||
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

  const normalizedCategory = normalizeRedTagCategory(
    input.category || input.itemCategory || input.category5M || input.redFlagType
  );
  const normalizedAction = normalizeActionRecommended(
    input.actionRecommended || input.proposedDisposal
  );
  const holdingLoc =
    input.holdingLocation?.trim() ||
    (input.location && input.location !== rawArea ? input.location.trim() : '') ||
    '';

  return fivesRedTagRepo.withRedTagTransaction(async (tx) => {
    const tagNo = await nextSequenceNumber('RT', year, 3, tx);
    return fivesRedTagRepo.createRedTag(
      {
        id: `rt-${crypto.randomUUID().slice(0, 12)}`,
        tagNo,
        dateTagged,
        taggedByUserId:
          matchedTagger?.id ?? (user.isServiceAccount ? null : user.id),
        taggedBy,
        itemDescription: input.itemDescription,
        category: normalizedCategory,
        quantity: quantityStr,
        plantId: location.plantId,
        zoneId: location.zoneId,
        areaId: location.areaId,
        areaFound: rawArea || location.areaName || 'Shopfloor Gangway',
        holdingLocation: holdingLoc,
        reason: input.reason || input.reasonForTagging || 'Surplus / Excess Stock',
        estimatedValueInr: input.estimatedValueInr ?? 0,
        actionRecommended: normalizedAction,
        dispositionDeadline,
        dispositionApprovedBy: '',
        dispositionApprovedByUserId: null,
        disposedDate: '',
        dispositionNotes: input.dispositionNotes || '',
        status: 'Tagged',
        photoUrl,
        auditId: input.auditId ?? null,
        sourceRedFlagId: input.sourceRedFlagId?.trim() || null,
        sourceRedFlagNo: input.sourceRedFlagNo?.trim() || null,
        createdByUserId: user.isServiceAccount ? null : user.id,
      },
      tx
    );
  });
}

export async function createRedTagFromRedFlag(
  input: {
    redFlagId: string;
    redFlagNo: string;
    description: string;
    category5M?: string;
    redFlagType?: string;
    redFlagSubType?: string;
    lineName?: string;
    stationName?: string;
    plantName?: string;
    suspectQtyQuarantined?: number;
    quarantineLocation?: string;
    targetPersonName?: string;
    targetDate?: string;
    photoUrl?: string | null;
    estimatedValueInr?: number;
  },
  user: AuthenticatedUser
) {
  const areaFound =
    input.lineName?.trim() ||
    (input.stationName && input.plantName
      ? `${input.stationName} (${input.plantName})`
      : input.stationName || input.plantName) ||
    'Shopfloor Containment Zone';

  return createRedTag(
    {
      dateTagged: new Date().toISOString().split('T')[0],
      taggedBy: input.targetPersonName?.trim() || user.displayLabel,
      itemDescription: `[${input.redFlagNo}] Suspect quarantined material: ${input.description.slice(0, 180)}`,
      category: normalizeRedTagCategory(input.category5M || input.redFlagType),
      quantity: input.suspectQtyQuarantined ?? 1,
      unit: 'pcs',
      areaFound,
      holdingLocation:
        input.quarantineLocation?.trim() ||
        `${input.stationName || areaFound} Quarantine`,
      reason: 'Defective / Damaged',
      estimatedValueInr: input.estimatedValueInr ?? 0,
      actionRecommended: 'Relocate to Red Tag Area',
      dispositionDeadline: input.targetDate,
      dispositionNotes: `Linked from Red Flag ${input.redFlagNo}: ${
        input.redFlagSubType || input.description.slice(0, 120)
      }`,
      status: 'Tagged',
      photoUrl: input.photoUrl ?? null,
      sourceRedFlagId: input.redFlagId,
      sourceRedFlagNo: input.redFlagNo,
    },
    user
  );
}

export async function updateRedTag(
  id: string,
  updates: {
    itemDescription?: string;
    category?: string;
    quantity?: string | number;
    areaId?: string;
    areaFound?: string;
    holdingLocation?: string;
    reason?: string;
    estimatedValueInr?: number;
    actionRecommended?: string;
    dispositionDeadline?: string;
    dispositionApprovedBy?: string;
    disposedDate?: string;
    dispositionNotes?: string;
    status?: string;
    photoUrl?: string | null;
  },
  user: AuthenticatedUser
) {
  const existing = await fivesRedTagRepo.findRedTagById(id);
  if (!existing) throw new NotFoundError('Red Tag not found');

  const nextStatus =
    updates.status !== undefined ? normalizeStatus(updates.status) : undefined;
  const isStatusChange = nextStatus !== undefined && nextStatus !== existing.status;

  // Approval & disposal decisions are strictly role-gated
  const isDispositionDecision =
    nextStatus === 'Approved for Disposal' ||
    nextStatus === 'Disposed / Closed' ||
    updates.dispositionApprovedBy !== undefined ||
    updates.disposedDate !== undefined;

  if (isDispositionDecision) {
    assertRole(user, MANAGEMENT_ROLES, 'approve or close Red Tag disposition');
  }

  if (existing.status === 'Disposed / Closed') {
    throw new ConflictError(
      'Disposed / Closed Red Tags are finalized and cannot be modified',
      { currentStatus: existing.status }
    );
  }

  if (isStatusChange) {
    const allowedNext = RED_TAG_TRANSITIONS[existing.status] ?? [];
    if (!allowedNext.includes(nextStatus!)) {
      throw new ConflictError(
        `Invalid Red Tag lifecycle transition from "${existing.status}" to "${nextStatus}". Enforced lifecycle: Tagged -> In Holding Area -> Approved for Disposal -> Disposed / Closed.`,
        {
          currentStatus: existing.status,
          requestedStatus: nextStatus,
          allowedNextStatuses: allowedNext,
        }
      );
    }
  }

  if (nextStatus === 'Disposed / Closed') {
    const effectiveApprover = (
      existing.dispositionApprovedBy ||
      updates.dispositionApprovedBy ||
      ''
    ).trim();
    if (!effectiveApprover) {
      throw new ValidationError(
        'Disposal requires an approver (dispositionApprovedBy)',
        [
          {
            path: 'dispositionApprovedBy',
            message: 'An approver is required to dispose a Red Tag',
          },
        ]
      );
    }

    const effectiveDisposedDate = (
      updates.disposedDate ??
      existing.disposedDate ??
      ''
    ).trim();
    if (!effectiveDisposedDate) {
      throw new ValidationError(
        'Disposal requires a disposal date (disposedDate)',
        [
          {
            path: 'disposedDate',
            message: 'Disposal date (YYYY-MM-DD) is required to close a Red Tag',
          },
        ]
      );
    }
  }

  const location =
    updates.areaFound !== undefined || updates.areaId !== undefined
      ? await resolveMasterLocation({
          areaId: updates.areaId ?? existing.areaId,
          area: updates.areaFound ?? existing.areaFound,
        })
      : null;

  const photoUrl =
    updates.photoUrl !== undefined
      ? await resolvePhotoUrl(
          updates.photoUrl,
          'fives-redtag',
          user.isServiceAccount ? null : user.id
        )
      : undefined;

  return fivesRedTagRepo.withRedTagTransaction(async (tx) => {
    const patch: Record<string, unknown> = {};
    if (updates.itemDescription !== undefined) {
      patch.itemDescription = updates.itemDescription;
    }
    if (updates.category !== undefined) {
      patch.category = normalizeRedTagCategory(updates.category);
    }
    if (updates.quantity !== undefined) {
      patch.quantity = String(updates.quantity);
    }
    if (location) {
      patch.plantId = location.plantId;
      patch.zoneId = location.zoneId;
      patch.areaId = location.areaId;
      patch.areaFound = updates.areaFound ?? location.areaName ?? existing.areaFound;
    }
    if (updates.holdingLocation !== undefined) {
      patch.holdingLocation = updates.holdingLocation;
    }
    if (updates.reason !== undefined) patch.reason = updates.reason;
    if (updates.estimatedValueInr !== undefined) {
      patch.estimatedValueInr = updates.estimatedValueInr;
    }
    if (updates.actionRecommended !== undefined) {
      patch.actionRecommended = normalizeActionRecommended(updates.actionRecommended);
    }
    if (updates.dispositionDeadline !== undefined) {
      patch.dispositionDeadline = updates.dispositionDeadline;
    }
    if (updates.dispositionNotes !== undefined) {
      patch.dispositionNotes = updates.dispositionNotes;
    }
    if (photoUrl !== undefined) patch.photoUrl = photoUrl;

    if (isStatusChange && nextStatus) {
      patch.status = nextStatus;
      if (nextStatus === 'Approved for Disposal') {
        patch.dispositionApprovedBy =
          updates.dispositionApprovedBy?.trim() || user.displayLabel;
        patch.dispositionApprovedByUserId = user.isServiceAccount ? null : user.id;
      } else if (nextStatus === 'Disposed / Closed') {
        patch.dispositionApprovedBy =
          existing.dispositionApprovedBy ||
          updates.dispositionApprovedBy?.trim() ||
          user.displayLabel;
        if (!existing.dispositionApprovedByUserId && !user.isServiceAccount) {
          patch.dispositionApprovedByUserId = user.id;
        }
        patch.disposedDate = (
          updates.disposedDate ?? existing.disposedDate
        ).trim();
      }
    } else {
      if (updates.dispositionApprovedBy !== undefined) {
        patch.dispositionApprovedBy = updates.dispositionApprovedBy;
      }
      if (updates.disposedDate !== undefined) {
        patch.disposedDate = updates.disposedDate;
      }
    }

    const updated = await fivesRedTagRepo.updateRedTag(id, patch, tx);
    if (!updated) throw new NotFoundError('Red Tag not found');
    return updated;
  });
}

export async function moveToHolding(
  id: string,
  input: {
    holdingLocation?: string;
    dispositionDeadline?: string;
    dispositionNotes?: string;
  },
  user: AuthenticatedUser
) {
  return updateRedTag(
    id,
    {
      ...input,
      status: 'In Holding Area',
    },
    user
  );
}

export async function approveDisposal(
  id: string,
  input: {
    dispositionApprovedBy?: string;
    actionRecommended?: string;
    dispositionDeadline?: string;
    dispositionNotes?: string;
  },
  user: AuthenticatedUser
) {
  return updateRedTag(
    id,
    {
      ...input,
      status: 'Approved for Disposal',
    },
    user
  );
}

export async function disposeRedTag(
  id: string,
  input: {
    disposedDate: string;
    dispositionApprovedBy?: string;
    dispositionNotes?: string;
  },
  user: AuthenticatedUser
) {
  return updateRedTag(
    id,
    {
      ...input,
      status: 'Disposed / Closed',
    },
    user
  );
}

export async function deleteRedTag(id: string) {
  const existing = await fivesRedTagRepo.findRedTagById(id);
  if (!existing) throw new NotFoundError('Red Tag not found');

  if (existing.status === 'Disposed / Closed') {
    throw new ConflictError('Disposed / Closed Red Tags cannot be deleted');
  }

  const deleted = await fivesRedTagRepo.deleteRedTag(id);
  if (!deleted) throw new NotFoundError('Red Tag not found');
  return deleted;
}
