import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { ConflictError, UnauthorizedError, ValidationError } from '../lib/errors';
import { signAuthToken, type AuthenticatedUser } from '../middleware/auth';
import * as mastersRepo from '../repos/masters.repo';
import type { UserRole } from '../db/schema';

export interface LoginInput {
  username: string;
  password: string;
}

export async function login(input: LoginInput) {
  const userRow = await mastersRepo.findUserWithPasswordByLogin(input.username);
  if (!userRow) {
    throw new UnauthorizedError('Invalid username or password');
  }
  if (!userRow.isActive) {
    throw new UnauthorizedError('User account is deactivated');
  }

  const passwordValid = await bcrypt.compare(input.password, userRow.passwordHash);
  if (!passwordValid) {
    throw new UnauthorizedError('Invalid username or password');
  }

  await mastersRepo.touchLastLogin(userRow.id);

  const token = signAuthToken({
    id: userRow.id,
    username: userRow.username,
    role: userRow.role,
  });

  const { passwordHash: _ignored, ...safeUser } = userRow;
  return {
    token,
    user: safeUser,
  };
}

export async function registerUser(input: {
  employeeCode: string;
  username: string;
  fullName: string;
  displayLabel?: string;
  email: string;
  password: string;
  role: UserRole;
  designation?: string;
  department?: string;
  plantId?: string | null;
  zoneId?: string | null;
  areaId?: string | null;
}) {
  if (input.plantId) {
    const p = await mastersRepo.findPlantById(input.plantId);
    if (!p) throw new ValidationError('Invalid plantId reference');
  }
  if (input.zoneId) {
    const z = await mastersRepo.findZoneById(input.zoneId);
    if (!z) throw new ValidationError('Invalid zoneId reference');
  }
  if (input.areaId) {
    const a = await mastersRepo.findAreaById(input.areaId);
    if (!a) throw new ValidationError('Invalid areaId reference');
  }

  const existingByLogin = await mastersRepo.findUserWithPasswordByLogin(input.username);
  if (existingByLogin) {
    throw new ConflictError(`Username "${input.username}" already exists`);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const displayLabel =
    input.displayLabel ||
    (input.designation ? `${input.fullName} (${input.designation})` : input.fullName);

  return mastersRepo.createUser({
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    employeeCode: input.employeeCode,
    username: input.username.toLowerCase(),
    fullName: input.fullName,
    displayLabel,
    email: input.email.toLowerCase(),
    passwordHash,
    role: input.role,
    designation: input.designation || '',
    department: input.department || '',
    plantId: input.plantId ?? null,
    zoneId: input.zoneId ?? null,
    areaId: input.areaId ?? null,
    isActive: true,
  });
}

export async function getCurrentUserProfile(user: AuthenticatedUser) {
  const [plant, zone, area] = await Promise.all([
    user.plantId ? mastersRepo.findPlantById(user.plantId) : Promise.resolve(null),
    user.zoneId ? mastersRepo.findZoneById(user.zoneId) : Promise.resolve(null),
    user.areaId ? mastersRepo.findAreaById(user.areaId) : Promise.resolve(null),
  ]);

  return {
    ...user,
    plant: plant ? { id: plant.id, code: plant.code, name: plant.name } : null,
    zone: zone ? { id: zone.id, code: zone.code, name: zone.name } : null,
    area: area ? { id: area.id, code: area.code, name: area.name } : null,
  };
}
