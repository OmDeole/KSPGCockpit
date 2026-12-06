import { z } from 'zod';

const photoInputSchema = z
  .string()
  .trim()
  .max(15 * 1024 * 1024)
  .refine(
    (val) =>
      val === '' ||
      val.startsWith('/uploads/') ||
      val.startsWith('http://') ||
      val.startsWith('https://') ||
      val.startsWith('data:image/'),
    'Photo must be a valid URL (/uploads/... or http(s)://...) or image data URI'
  )
  .nullable()
  .optional();

const benefitsObjSchema = z.object({
  p: z.boolean().default(false),
  q: z.boolean().default(false),
  c: z.boolean().default(false),
  d: z.boolean().default(false),
  s: z.boolean().default(false),
  m: z.boolean().default(false),
});

export const createKaizenSchema = z.object({
  month: z.string().trim().max(30).optional(),
  suggestionDate: z.string().trim().max(20).optional(),
  title: z.string().trim().min(2, 'Kaizen title is required').max(500),
  problemBefore: z.string().trim().max(5000).optional().default(''),
  counterMeasureAfter: z.string().trim().max(5000).optional().default(''),
  area: z.string().trim().max(200).optional().default(''),
  minifactory: z.string().trim().max(100).optional().default(''),
  location: z.string().trim().max(200).optional().default(''),
  machine: z.string().trim().max(200).optional().default(''),
  closingTargetDate: z.string().trim().max(20).optional().default(''),
  implementedDate: z.string().trim().max(20).optional().default(''),
  implementationDate: z.string().trim().max(20).optional(),
  costSave: z.coerce.number().min(0).max(1_000_000_000).optional().default(0),
  benefits: z.union([benefitsObjSchema, z.string()]).optional(),
  ideaBy: z.string().trim().max(200).optional(),
  implementedBy: z.string().trim().max(200).optional().default(''),
  preparedBy: z.string().trim().max(200).optional().default(''),
  approvedBy: z.string().trim().max(200).optional().default(''),
  verifiedBy: z.string().trim().max(200).optional().default(''),
  teamMembers: z.string().trim().max(500).optional(),
  status: z
    .enum(['Pending', 'Approved', 'Good Point', 'Rejected', 'Submitted'])
    .optional()
    .default('Pending'),
  classification: z
    .enum(['Kaizen', 'Good Point', 'Pending', 'None'])
    .optional()
    .default('Pending'),
  remark: z.string().trim().max(2000).optional().default(''),
  photoBefore: photoInputSchema,
  photoAfter: photoInputSchema,
  result: z.string().trim().max(3000).optional().default(''),
  impactAssessment: z.record(z.string(), z.unknown()).nullable().optional(),
  cftVotes: z
    .array(
      z.object({
        voterName: z.string().trim().min(1),
        rank: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      })
    )
    .nullable()
    .optional(),
});

export const updateKaizenSchema = createKaizenSchema.partial();

export const aiAssistKaizenSchema = z
  .object({
    title: z.string().trim().max(500).optional().default(''),
    problemBefore: z.string().trim().max(5000).optional().default(''),
    counterMeasureAfter: z.string().trim().max(5000).optional().default(''),
    area: z.string().trim().max(200).optional().default(''),
    minifactory: z.string().trim().max(100).optional().default(''),
  })
  .refine((d) => Boolean(d.problemBefore || d.counterMeasureAfter), {
    message:
      'Please provide at least a problem description or countermeasure description to use AI Assist.',
  });

export const createImpactActionSchema = z.object({
  kaizenSrNo: z.string().trim().max(64).optional().default('KZ-GENERAL'),
  kaizenTitle: z.string().trim().max(500).optional().default('General Shopfloor Action'),
  department: z.string().trim().max(100).optional().default('MF1'),
  category: z.string().trim().max(80).optional().default('Method'),
  impactDescription: z.string().trim().min(2).max(2000),
  assignedOwner: z.string().trim().max(200).optional().default('Unassigned'),
  targetDate: z.string().trim().max(20).optional(),
  status: z.enum(['Open', 'In Progress', 'Closed']).optional().default('Open'),
  actionTaken: z.string().trim().max(2000).optional().default(''),
  closedDate: z.string().trim().max(20).optional().default(''),
  verifiedBy: z.string().trim().max(200).optional().default(''),
});

export const updateImpactActionSchema = createImpactActionSchema.partial();
