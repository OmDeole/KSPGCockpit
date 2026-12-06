import { z } from 'zod';
import { ROLE_VALUES } from '../db/schema';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username or email is required').max(150),
  password: z.string().min(1, 'Password is required').max(200),
});

export const registerUserSchema = z.object({
  employeeCode: z.string().trim().min(2).max(50),
  username: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, digits, ., _, -'),
  fullName: z.string().trim().min(2).max(150),
  displayLabel: z.string().trim().min(2).max(200).optional(),
  email: z.string().trim().email().max(200),
  password: z.string().min(6, 'Password must be at least 6 characters').max(200),
  role: z.enum(ROLE_VALUES),
  designation: z.string().trim().max(150).optional().default(''),
  department: z.string().trim().max(100).optional().default(''),
  plantId: z.string().trim().max(64).nullable().optional(),
  zoneId: z.string().trim().max(64).nullable().optional(),
  areaId: z.string().trim().max(64).nullable().optional(),
});
