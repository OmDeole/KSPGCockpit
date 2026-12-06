import { z } from 'zod';

export const createSafetyIncidentSchema = z.object({
  incidentDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'incidentDate must be YYYY-MM-DD')
    .optional(),
  type: z
    .enum(['Unsafe Act', 'Unsafe Condition', 'Near Miss', 'Minor Injury'])
    .optional()
    .default('Near Miss'),
  area: z.string().trim().min(1, 'Area is required').max(200),
  description: z.string().trim().min(2, 'Description is required').max(3000),
  reportedBy: z.string().trim().max(200).optional(),
  immediateAction: z.string().trim().max(2000).optional().default(''),
  status: z.enum(['Open', 'Closed']).optional().default('Open'),
  targetDate: z.string().trim().max(20).optional().default(''),
  closedDate: z.string().trim().max(20).optional().default(''),
});

export const updateSafetyIncidentSchema = createSafetyIncidentSchema.partial();
