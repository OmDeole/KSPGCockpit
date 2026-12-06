import crypto from 'crypto';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../lib/errors';
import type { AuthenticatedUser } from '../middleware/auth';
import { assertRole, ADMIN_ROLES, VERIFIER_ROLES } from '../middleware/rbac';
import * as fivesGembaRepo from '../repos/fivesGemba.repo';
import * as mastersRepo from '../repos/masters.repo';
import { nextSequenceNumber } from '../repos/sequence.repo';
import { resolveMasterLocation } from './masters.service';

const DEFAULT_GEMBA_SHIFTS = ['Shift 1', 'Shift 2', 'Shift 3'] as const;
const MAX_REPORT_WINDOW_DAYS = 31;

function enumerateIsoDates(dateFrom: string, dateTo: string): string[] {
  const startParts = dateFrom.split('-').map(Number);
  const endParts = dateTo.split('-').map(Number);
  const startUtc = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]);
  const endUtc = Date.UTC(endParts[0], endParts[1] - 1, endParts[2]);

  if (!Number.isFinite(startUtc) || !Number.isFinite(endUtc)) {
    throw new ValidationError('Invalid date range parameters');
  }
  if (startUtc > endUtc) {
    throw new ValidationError('dateFrom cannot be after dateTo');
  }

  const totalDays = Math.floor((endUtc - startUtc) / 86_400_000) + 1;
  if (totalDays > MAX_REPORT_WINDOW_DAYS) {
    throw new ValidationError(
      `Missed Gemba report window cannot exceed ${MAX_REPORT_WINDOW_DAYS} days`
    );
  }

  const out: string[] = [];
  for (let d = 0; d < totalDays; d++) {
    out.push(new Date(startUtc + d * 86_400_000).toISOString().split('T')[0]);
  }
  return out;
}

// ===================== Gemba Template Management =====================

export async function listTemplateItems(options?: {
  includeInactive?: boolean;
  pillar?: string;
}) {
  return fivesGembaRepo.listTemplates(options);
}

export async function createTemplateItem(
  input: {
    id?: string;
    sortOrder?: number;
    pillar?: string;
    task: string;
    detail: string;
    isActive?: boolean;
  },
  user: AuthenticatedUser
) {
  assertRole(user, ADMIN_ROLES, 'create Gemba routine template item');

  const existingAll = await fivesGembaRepo.listTemplates({
    includeInactive: true,
  });
  const id = input.id?.trim() || `g-${crypto.randomUUID().slice(0, 6)}`;
  if (existingAll.some((t) => t.id === id)) {
    throw new ConflictError(`Gemba template item "${id}" already exists`);
  }

  const maxOrder = existingAll.reduce(
    (max, item) => Math.max(max, item.sortOrder),
    0
  );

  return fivesGembaRepo.createTemplate({
    id,
    sortOrder: input.sortOrder ?? maxOrder + 1,
    pillar: input.pillar || '3S-Shine',
    task: input.task.trim(),
    detail: input.detail.trim(),
    isActive: input.isActive ?? true,
    updatedByUserId: user.isServiceAccount ? null : user.id,
  });
}

export async function updateTemplateItem(
  id: string,
  updates: {
    sortOrder?: number;
    pillar?: string;
    task?: string;
    detail?: string;
    isActive?: boolean;
  },
  user: AuthenticatedUser
) {
  assertRole(user, ADMIN_ROLES, 'update Gemba routine template item');

  const existing = await fivesGembaRepo.findTemplateById(id);
  if (!existing) {
    throw new NotFoundError(`Gemba template item "${id}" not found`);
  }

  const patch: Partial<fivesGembaRepo.GembaTemplateRow> = {
    updatedByUserId: user.isServiceAccount ? null : user.id,
  };
  if (updates.sortOrder !== undefined) patch.sortOrder = updates.sortOrder;
  if (updates.pillar !== undefined) patch.pillar = updates.pillar;
  if (updates.task !== undefined) patch.task = updates.task.trim();
  if (updates.detail !== undefined) patch.detail = updates.detail.trim();
  if (updates.isActive !== undefined) patch.isActive = updates.isActive;

  const updated = await fivesGembaRepo.updateTemplate(id, patch);
  if (!updated) throw new NotFoundError(`Gemba template item "${id}" not found`);
  return updated;
}

export async function deactivateTemplateItem(
  id: string,
  user: AuthenticatedUser
) {
  assertRole(user, ADMIN_ROLES, 'deactivate Gemba routine template item');

  const existing = await fivesGembaRepo.findTemplateById(id);
  if (!existing) {
    throw new NotFoundError(`Gemba template item "${id}" not found`);
  }

  const updated = await fivesGembaRepo.updateTemplate(id, {
    isActive: false,
    updatedByUserId: user.isServiceAccount ? null : user.id,
  });
  if (!updated) throw new NotFoundError(`Gemba template item "${id}" not found`);
  return updated;
}

// ===================== Gemba Daily Sign-Offs =====================

export async function listSignoffs(filters?: {
  signoffDate?: string;
  dateFrom?: string;
  dateTo?: string;
  shift?: string;
  plantId?: string;
  zoneId?: string;
  areaId?: string;
  status?: string;
  limit?: number;
}) {
  const items = await fivesGembaRepo.listSignoffs(filters);
  return {
    items,
    meta: {
      total: items.length,
      pendingCosignCount: items.filter((i) => i.status === 'Pending Co-Sign')
        .length,
      cosignedCount: items.filter((i) => i.status === 'Co-Signed').length,
    },
  };
}

export async function getSignoffById(id: string) {
  const item = await fivesGembaRepo.findSignoffById(id);
  if (!item) throw new NotFoundError('Gemba sign-off record not found');
  return item;
}

type ItemsCheckedInput =
  | Array<{
      templateId: string;
      task?: string;
      checked: boolean;
      notes?: string;
    }>
  | Record<string, boolean>;

export async function createSignoff(
  input: {
    signoffDate?: string;
    shift?: string;
    plantId?: string;
    zoneId?: string;
    areaId?: string;
    zoneName?: string;
    areaName?: string;
    operatorName?: string;
    itemsChecked: ItemsCheckedInput;
    notes?: string;
  },
  user: AuthenticatedUser
) {
  const actorUserId = user.isServiceAccount ? null : user.id;
  const userRecord = actorUserId
    ? await mastersRepo.findUserById(actorUserId)
    : null;

  let requestedZoneId = input.zoneId;
  if (!requestedZoneId && input.zoneName?.trim()) {
    const allZones = await mastersRepo.listZones(input.plantId, false);
    const needle = input.zoneName.trim().toLowerCase();
    const matchedZone = allZones.find(
      (z) => z.name.toLowerCase() === needle || z.code.toLowerCase() === needle
    );
    if (matchedZone) requestedZoneId = matchedZone.id;
  }

  const location = await resolveMasterLocation({
    plantId: input.plantId ?? userRecord?.plantId,
    zoneId: requestedZoneId ?? (!input.areaId && !input.areaName ? userRecord?.zoneId : undefined),
    areaId: input.areaId ?? (!input.zoneId && !input.areaName ? userRecord?.areaId : undefined),
    area: input.areaName,
    plantZone: input.zoneName,
  });

  const now = new Date();
  const todayIso = now.toISOString().split('T')[0];
  const signoffDate = input.signoffDate || todayIso;
  const year = Number(signoffDate.slice(0, 4)) || now.getFullYear();
  const shift = input.shift || 'Shift 1';

  return fivesGembaRepo.withGembaTransaction(async (tx) => {
    const activeTemplates = await fivesGembaRepo.listTemplates(
      { includeInactive: false },
      tx
    );
    if (activeTemplates.length === 0) {
      throw new ValidationError(
        'No active Daily Gemba routine template items are configured'
      );
    }

    const entryMap = new Map<string, { checked: boolean; notes?: string }>();
    if (Array.isArray(input.itemsChecked)) {
      for (const item of input.itemsChecked) {
        entryMap.set(item.templateId.trim(), {
          checked: item.checked === true,
          ...(item.notes?.trim() ? { notes: item.notes.trim() } : {}),
        });
      }
    } else {
      for (const templateId of Object.keys(input.itemsChecked)) {
        entryMap.set(templateId.trim(), {
          checked: input.itemsChecked[templateId] === true,
        });
      }
    }

    const missingTemplateIds: string[] = [];
    const uncheckedTemplateIds: string[] = [];
    const normalizedItems: fivesGembaRepo.GembaCheckedItemDto[] = [];

    for (const tpl of activeTemplates) {
      const submitted = entryMap.get(tpl.id);
      if (!submitted) {
        missingTemplateIds.push(tpl.id);
      } else if (!submitted.checked) {
        uncheckedTemplateIds.push(tpl.id);
      }
      normalizedItems.push({
        templateId: tpl.id,
        task: tpl.task,
        checked: submitted?.checked === true,
        ...(submitted?.notes ? { notes: submitted.notes } : {}),
      });
    }

    if (missingTemplateIds.length > 0 || uncheckedTemplateIds.length > 0) {
      throw new ValidationError(
        'All active Daily Gemba routine items must be checked before sign-off.',
        {
          requiredCount: activeTemplates.length,
          missingTemplateIds,
          uncheckedTemplateIds,
        }
      );
    }

    const signoffNo = await nextSequenceNumber('GMB', year, 3, tx);

    return fivesGembaRepo.createSignoff(
      {
        id: `gmb-${crypto.randomUUID().slice(0, 12)}`,
        signoffNo,
        signoffDate,
        shift,
        plantId: location.plantId,
        zoneId: location.zoneId,
        areaId: location.areaId,
        zoneName: location.zoneName || input.zoneName?.trim() || '',
        areaName: location.areaName || input.areaName?.trim() || '',
        operatorUserId: actorUserId,
        operatorName: input.operatorName?.trim() || user.displayLabel,
        itemsChecked: normalizedItems,
        allItemsChecked: true,
        notes: input.notes?.trim() || '',
        status: 'Pending Co-Sign',
        signedOffAt: now,
        supervisorUserId: null,
        supervisorName: '',
        supervisorCosignedAt: null,
        supervisorNotes: '',
        createdByUserId: actorUserId,
      },
      tx
    );
  });
}

export async function cosignSignoff(
  id: string,
  input: { supervisorNotes?: string },
  user: AuthenticatedUser
) {
  assertRole(user, VERIFIER_ROLES, 'co-sign Daily Gemba routine sign-off');
  const actorUserId = user.isServiceAccount ? null : user.id;

  return fivesGembaRepo.withGembaTransaction(async (tx) => {
    const existing = await fivesGembaRepo.findSignoffById(id, tx);
    if (!existing) {
      throw new NotFoundError('Gemba sign-off record not found');
    }

    if (existing.status === 'Co-Signed') {
      throw new ConflictError(
        `Gemba sign-off ${existing.signoffNo} is already Co-Signed by ${existing.supervisorName}`
      );
    }

    if (!existing.allItemsChecked) {
      throw new ConflictError(
        `Gemba sign-off ${existing.signoffNo} cannot be co-signed because not all routine items were checked`
      );
    }

    const updated = await fivesGembaRepo.updateSignoff(
      id,
      {
        supervisorUserId: actorUserId,
        supervisorName: user.displayLabel,
        supervisorCosignedAt: new Date(),
        supervisorNotes: input.supervisorNotes?.trim() || '',
        status: 'Co-Signed',
      },
      tx
    );
    if (!updated) throw new NotFoundError('Gemba sign-off record not found');
    return updated;
  });
}

// ===================== Missed Gemba Report by Zone & Shift =====================

export async function getMissedGembaReport(query: {
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  plantId?: string;
  zoneId?: string;
  shifts?: string;
}) {
  const todayIso = new Date().toISOString().split('T')[0];
  const dateFrom = query.date || query.dateFrom || query.dateTo || todayIso;
  const dateTo = query.date || query.dateTo || query.dateFrom || todayIso;
  const dates = enumerateIsoDates(dateFrom, dateTo);

  const rawShifts = query.shifts
    ? query.shifts
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [...DEFAULT_GEMBA_SHIFTS];
  const shifts = Array.from(new Set(rawShifts));
  if (shifts.length === 0) {
    throw new ValidationError('At least one shift must be specified');
  }

  let zones = await mastersRepo.listZones(query.plantId, true);
  if (query.zoneId) {
    zones = zones.filter((z) => z.id === query.zoneId);
    if (zones.length === 0) {
      throw new ValidationError(
        `Active zone "${query.zoneId}" not found for report filter`
      );
    }
  }

  const signoffs = await fivesGembaRepo.findSignoffsInRange({
    dateFrom,
    dateTo,
    plantId: query.plantId,
    zoneId: query.zoneId,
  });

  const slotMap = new Map<string, fivesGembaRepo.GembaSignoffDto[]>();
  for (const signoff of signoffs) {
    if (!signoff.zoneId) continue;
    const key = `${signoff.signoffDate}|${signoff.zoneId}|${signoff.shift}`;
    const bucket = slotMap.get(key);
    if (bucket) {
      bucket.push(signoff);
    } else {
      slotMap.set(key, [signoff]);
    }
  }

  const missedSlots: Array<{
    date: string;
    zoneId: string;
    zoneCode: string;
    zoneName: string;
    plantId: string;
    minifactory: string;
    shift: string;
  }> = [];

  const zoneCounters = new Map(
    zones.map((z) => [
      z.id,
      {
        zoneId: z.id,
        zoneCode: z.code,
        zoneName: z.name,
        plantId: z.plantId,
        minifactory: z.minifactory,
        expectedSlots: 0,
        submittedSlots: 0,
        cosignedSlots: 0,
        pendingCosignSlots: 0,
        missedSlots: 0,
        missedShifts: new Set<string>(),
      },
    ])
  );

  const shiftCounters = new Map(
    shifts.map((shift) => [
      shift,
      {
        shift,
        expectedSlots: 0,
        submittedSlots: 0,
        cosignedSlots: 0,
        pendingCosignSlots: 0,
        missedSlots: 0,
        missedZoneIds: new Set<string>(),
        missedZoneNames: new Set<string>(),
      },
    ])
  );

  let expectedSlots = 0;
  let submittedSlots = 0;
  let cosignedSlots = 0;
  let pendingCosignSlots = 0;
  let missedCount = 0;

  for (const date of dates) {
    for (const zone of zones) {
      for (const shift of shifts) {
        expectedSlots++;
        const zStat = zoneCounters.get(zone.id)!;
        const sStat = shiftCounters.get(shift)!;
        zStat.expectedSlots++;
        sStat.expectedSlots++;

        const records = slotMap.get(`${date}|${zone.id}|${shift}`) ?? [];
        if (records.length === 0) {
          missedCount++;
          zStat.missedSlots++;
          sStat.missedSlots++;
          zStat.missedShifts.add(shift);
          sStat.missedZoneIds.add(zone.id);
          sStat.missedZoneNames.add(zone.name);
          missedSlots.push({
            date,
            zoneId: zone.id,
            zoneCode: zone.code,
            zoneName: zone.name,
            plantId: zone.plantId,
            minifactory: zone.minifactory,
            shift,
          });
        } else {
          submittedSlots++;
          zStat.submittedSlots++;
          sStat.submittedSlots++;
          const hasCosigned = records.some((r) => r.status === 'Co-Signed');
          if (hasCosigned) {
            cosignedSlots++;
            zStat.cosignedSlots++;
            sStat.cosignedSlots++;
          } else {
            pendingCosignSlots++;
            zStat.pendingCosignSlots++;
            sStat.pendingCosignSlots++;
          }
        }
      }
    }
  }

  const byZone = Array.from(zoneCounters.values()).map((z) => ({
    zoneId: z.zoneId,
    zoneCode: z.zoneCode,
    zoneName: z.zoneName,
    plantId: z.plantId,
    minifactory: z.minifactory,
    expectedSlots: z.expectedSlots,
    submittedSlots: z.submittedSlots,
    cosignedSlots: z.cosignedSlots,
    pendingCosignSlots: z.pendingCosignSlots,
    missedSlots: z.missedSlots,
    compliancePct:
      z.expectedSlots > 0
        ? Math.round((z.submittedSlots / z.expectedSlots) * 100)
        : 100,
    missedShifts: Array.from(z.missedShifts),
  }));

  const byShift = Array.from(shiftCounters.values()).map((s) => ({
    shift: s.shift,
    expectedSlots: s.expectedSlots,
    submittedSlots: s.submittedSlots,
    cosignedSlots: s.cosignedSlots,
    pendingCosignSlots: s.pendingCosignSlots,
    missedSlots: s.missedSlots,
    compliancePct:
      s.expectedSlots > 0
        ? Math.round((s.submittedSlots / s.expectedSlots) * 100)
        : 100,
    missedZoneIds: Array.from(s.missedZoneIds),
    missedZones: Array.from(s.missedZoneNames),
  }));

  return {
    window: {
      dateFrom,
      dateTo,
      days: dates.length,
      zonesCount: zones.length,
      shifts,
    },
    summary: {
      expectedSlots,
      submittedSlots,
      cosignedSlots,
      pendingCosignSlots,
      missedCount,
      compliancePct:
        expectedSlots > 0 ? Math.round((submittedSlots / expectedSlots) * 100) : 100,
      verifiedCompliancePct:
        expectedSlots > 0 ? Math.round((cosignedSlots / expectedSlots) * 100) : 100,
    },
    byZone,
    byShift,
    missedSlots,
  };
}
