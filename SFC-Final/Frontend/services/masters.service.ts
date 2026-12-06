import crypto from 'crypto';
import { NotFoundError, ValidationError } from '../lib/errors';
import * as mastersRepo from '../repos/masters.repo';
import { listSequences } from '../repos/sequence.repo';
import { ROLE_VALUES, type UserRole } from '../db/schema';

export interface ResolvedLocation {
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  areaName: string;
  zoneName: string;
  areaOwnerName: string;
}

export async function resolveMasterLocation(input: {
  plantId?: string | null;
  zoneId?: string | null;
  areaId?: string | null;
  area?: string;
  plantZone?: string;
}): Promise<ResolvedLocation> {
  let plantId: string | null = input.plantId ?? null;
  let zoneId: string | null = input.zoneId ?? null;
  let areaId: string | null = input.areaId ?? null;
  let areaName = input.area?.trim() || '';
  let zoneName = input.plantZone?.trim() || '';
  let areaOwnerName = '';

  if (areaId) {
    const areaRow = await mastersRepo.findAreaById(areaId);
    if (!areaRow) {
      throw new ValidationError(`Referenced areaId "${areaId}" does not exist`);
    }
    areaId = areaRow.id;
    zoneId = zoneId ?? areaRow.zoneId;
    plantId = plantId ?? areaRow.plantId;
    areaOwnerName = areaRow.ownerName || '';
    if (!areaName) areaName = areaRow.name;
  } else if (areaName) {
    const matchedArea = await mastersRepo.findAreaByNameOrCode(areaName);
    if (matchedArea) {
      areaId = matchedArea.id;
      zoneId = zoneId ?? matchedArea.zoneId;
      plantId = plantId ?? matchedArea.plantId;
      areaOwnerName = matchedArea.ownerName || '';
    }
  }

  if (zoneId) {
    const zoneRow = await mastersRepo.findZoneById(zoneId);
    if (!zoneRow) {
      throw new ValidationError(`Referenced zoneId "${zoneId}" does not exist`);
    }
    plantId = plantId ?? zoneRow.plantId;
    if (!zoneName) zoneName = zoneRow.name;
  }

  if (plantId) {
    const plantRow = await mastersRepo.findPlantById(plantId);
    if (!plantRow) {
      throw new ValidationError(`Referenced plantId "${plantId}" does not exist`);
    }
  }

  return {
    plantId,
    zoneId,
    areaId,
    areaName,
    zoneName,
    areaOwnerName,
  };
}

export async function getLookups() {
  const [plants, zones, areas, users, sequences] = await Promise.all([
    mastersRepo.listPlants(true),
    mastersRepo.listZones(undefined, true),
    mastersRepo.listAreas({ activeOnly: true }),
    mastersRepo.listUsers(true),
    listSequences(),
  ]);

  return {
    plants,
    zones,
    areas,
    users: users.map((u) => ({
      id: u.id,
      employeeCode: u.employeeCode,
      username: u.username,
      fullName: u.fullName,
      displayLabel: u.displayLabel,
      role: u.role,
      department: u.department,
      plantId: u.plantId,
      zoneId: u.zoneId,
      areaId: u.areaId,
    })),
    roles: [...ROLE_VALUES],
    sequences,
  };
}

export async function listPlants() {
  return mastersRepo.listPlants(false);
}

export async function createPlant(input: {
  code: string;
  name: string;
  city?: string;
  state?: string;
  isActive?: boolean;
}) {
  return mastersRepo.createPlant({
    id: `plt-${crypto.randomUUID().slice(0, 8)}`,
    code: input.code.toUpperCase(),
    name: input.name,
    city: input.city ?? '',
    state: input.state ?? '',
    isActive: input.isActive ?? true,
  });
}

export async function updatePlant(
  id: string,
  updates: Partial<{
    code: string;
    name: string;
    city: string;
    state: string;
    isActive: boolean;
  }>
) {
  const updated = await mastersRepo.updatePlant(id, updates);
  if (!updated) throw new NotFoundError('Plant not found');
  return updated;
}

export async function listZones(plantId?: string) {
  return mastersRepo.listZones(plantId, false);
}

export async function createZone(input: {
  plantId: string;
  code: string;
  name: string;
  minifactory?: string;
  isActive?: boolean;
}) {
  const plant = await mastersRepo.findPlantById(input.plantId);
  if (!plant) {
    throw new ValidationError(`Referenced plantId "${input.plantId}" does not exist`);
  }
  return mastersRepo.createZone({
    id: `zn-${crypto.randomUUID().slice(0, 8)}`,
    plantId: input.plantId,
    code: input.code.toUpperCase(),
    name: input.name,
    minifactory: input.minifactory ?? '',
    isActive: input.isActive ?? true,
  });
}

export async function updateZone(
  id: string,
  updates: Partial<{
    plantId: string;
    code: string;
    name: string;
    minifactory: string;
    isActive: boolean;
  }>
) {
  if (updates.plantId) {
    const plant = await mastersRepo.findPlantById(updates.plantId);
    if (!plant) {
      throw new ValidationError(`Referenced plantId "${updates.plantId}" does not exist`);
    }
  }
  const updated = await mastersRepo.updateZone(id, updates);
  if (!updated) throw new NotFoundError('Zone not found');
  return updated;
}

export async function listAreas(filters?: {
  plantId?: string;
  zoneId?: string;
  activeOnly?: boolean;
}) {
  return mastersRepo.listAreas(filters);
}

export async function createArea(input: {
  plantId: string;
  zoneId: string;
  code: string;
  name: string;
  minifactory?: string;
  ownerName?: string;
  targetScorePct?: number;
  isActive?: boolean;
}) {
  const zone = await mastersRepo.findZoneById(input.zoneId);
  if (!zone) {
    throw new ValidationError(`Referenced zoneId "${input.zoneId}" does not exist`);
  }
  const plant = await mastersRepo.findPlantById(input.plantId);
  if (!plant) {
    throw new ValidationError(`Referenced plantId "${input.plantId}" does not exist`);
  }
  if (zone.plantId !== plant.id) {
    throw new ValidationError('Zone does not belong to the specified plant');
  }

  return mastersRepo.createArea({
    id: `area-${crypto.randomUUID().slice(0, 8)}`,
    plantId: input.plantId,
    zoneId: input.zoneId,
    code: input.code.toUpperCase(),
    name: input.name,
    minifactory: input.minifactory ?? zone.minifactory,
    ownerName: input.ownerName ?? '',
    targetScorePct: input.targetScorePct ?? 85,
    isActive: input.isActive ?? true,
  });
}

export async function updateArea(
  id: string,
  updates: Partial<{
    plantId: string;
    zoneId: string;
    code: string;
    name: string;
    minifactory: string;
    ownerName: string;
    targetScorePct: number;
    isActive: boolean;
  }>
) {
  if (updates.plantId) {
    const plant = await mastersRepo.findPlantById(updates.plantId);
    if (!plant) throw new ValidationError('Invalid plantId');
  }
  if (updates.zoneId) {
    const zone = await mastersRepo.findZoneById(updates.zoneId);
    if (!zone) throw new ValidationError('Invalid zoneId');
  }
  const updated = await mastersRepo.updateArea(id, updates);
  if (!updated) throw new NotFoundError('Area not found');
  return updated;
}

export async function listUsers() {
  return mastersRepo.listUsers(false);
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
) {
  if (updates.plantId) {
    const p = await mastersRepo.findPlantById(updates.plantId);
    if (!p) throw new ValidationError('Invalid plantId');
  }
  if (updates.zoneId) {
    const z = await mastersRepo.findZoneById(updates.zoneId);
    if (!z) throw new ValidationError('Invalid zoneId');
  }
  if (updates.areaId) {
    const a = await mastersRepo.findAreaById(updates.areaId);
    if (!a) throw new ValidationError('Invalid areaId');
  }

  const updated = await mastersRepo.updateUser(id, updates);
  if (!updated) throw new NotFoundError('User not found');
  return updated;
}
