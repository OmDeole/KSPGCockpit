import { z } from 'zod';
import { ROLE_VALUES } from '../db/schema';

export const idParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

export const createPlantSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .transform((s) => s.toUpperCase()),
  name: z.string().trim().min(2).max(150),
  city: z.string().trim().max(100).optional().default(''),
  state: z.string().trim().max(100).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const updatePlantSchema = createPlantSchema.partial();

export const createZoneSchema = z.object({
  plantId: z.string().trim().min(1).max(64),
  code: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .transform((s) => s.toUpperCase()),
  name: z.string().trim().min(2).max(150),
  minifactory: z.string().trim().max(64).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const updateZoneSchema = createZoneSchema.partial();

export const createAreaSchema = z.object({
  plantId: z.string().trim().min(1).max(64),
  zoneId: z.string().trim().min(1).max(64),
  code: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .transform((s) => s.toUpperCase()),
  name: z.string().trim().min(2).max(150),
  minifactory: z.string().trim().max(64).optional().default(''),
  ownerName: z.string().trim().max(150).optional().default(''),
  targetScorePct: z.coerce.number().int().min(0).max(100).optional().default(85),
  isActive: z.boolean().optional().default(true),
});

export const updateAreaSchema = createAreaSchema.partial();

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(150).optional(),
  displayLabel: z.string().trim().min(2).max(200).optional(),
  email: z.string().trim().email().max(200).optional(),
  role: z.enum(ROLE_VALUES).optional(),
  designation: z.string().trim().max(150).optional(),
  department: z.string().trim().max(100).optional(),
  plantId: z.string().trim().max(64).nullable().optional(),
  zoneId: z.string().trim().max(64).nullable().optional(),
  areaId: z.string().trim().max(64).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const listAreasQuerySchema = z.object({
  plantId: z.string().trim().optional(),
  zoneId: z.string().trim().optional(),
  activeOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v !== 'false'),
});
