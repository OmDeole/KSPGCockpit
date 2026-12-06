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

export const createPpsrReportSchema = z
  .object({
    title: z.string().trim().min(2, 'Title is required').max(500),
    problemStatement: z.string().trim().max(5000).optional().default(''),
    rootCauseAnalysis: z.string().trim().max(5000).optional().default(''),
    containmentAction: z.string().trim().max(5000).optional().default(''),
    permanentCorrectiveAction: z.string().trim().max(5000).optional().default(''),
    validationCheck: z.string().trim().max(5000).optional().default(''),
    status: z.enum(['Open', 'In-Progress', 'Closed']).optional().default('Open'),
    targetDate: z.string().trim().max(20).optional().default(''),
    leadOwner: z.string().trim().max(200).optional().default(''),
    sketchPhoto: photoInputSchema,
  })
  .passthrough();

export const updatePpsrReportSchema = createPpsrReportSchema.partial().passthrough();

export const createPpsrMeetingSchema = z.object({
  meetingDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'meetingDate must be YYYY-MM-DD')
    .optional(),
  chairperson: z.string().trim().min(1).max(200).optional(),
  attendees: z.string().trim().max(2000).optional().default(''),
  keyDiscussionPoints: z.string().trim().min(2).max(5000),
  discussedPpsrIds: z.array(z.string().trim()).optional().default([]),
  nextReviewDate: z.string().trim().max(20).optional().default(''),
});

export const aiPsqSchema = z
  .object({
    title: z.string().trim().max(500).optional().default(''),
    problemDescription: z.string().trim().max(5000).optional().default(''),
    area: z.string().trim().max(200).optional().default(''),
    line: z.string().trim().max(200).optional().default(''),
    station: z.string().trim().max(200).optional().default(''),
    partName: z.string().trim().max(200).optional().default(''),
    partNo: z.string().trim().max(100).optional().default(''),
    rejectionRate: z.string().trim().max(50).optional().default(''),
    scrapCost: z.string().trim().max(50).optional().default(''),
  })
  .refine((d) => Boolean(d.title || d.problemDescription), {
    message: 'Please provide problem title or description to generate PSQ Tree.',
  });

export const uploadPhotoQuerySchema = z.object({
  module: z
    .enum([
      'fives-audit',
      'fives-redtag',
      'fives-action',
      'fives-soc',
      'kaizen',
      'ppsr',
    ])
    .optional()
    .default('fives-audit'),
});
