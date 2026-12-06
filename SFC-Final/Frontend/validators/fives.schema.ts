import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const dateStringSchema = z
  .string()
  .trim()
  .regex(isoDateRegex, 'Date must be in YYYY-MM-DD format');

const photoInputSchema = z
  .string()
  .trim()
  .max(15 * 1024 * 1024, 'Photo payload exceeds limit')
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

// ===================== 5S Audits =====================

export const FIVE_S_PILLARS = [
  '1S-Sort',
  '2S-SetInOrder',
  '3S-Shine',
  '4S-Standardize',
  '5S-Sustain',
] as const;

export const fiveSChecklistItemSchema = z.object({
  id: z.string().trim().min(1, 'Checkpoint id is required').max(32),
  pillar: z.enum(FIVE_S_PILLARS).optional(),
  checkpoint: z.string().trim().min(1).max(200).optional(),
  criteria: z.string().trim().min(1).max(1000).optional(),
  standard: z.string().trim().min(1).max(1000).optional(),
  score: z.coerce.number().int().min(1, 'Score must be between 1 and 5').max(5, 'Score must be between 1 and 5'),
  findingNotes: z.string().trim().max(2000).optional().default(''),
  photoUrl: photoInputSchema,
});

// Client-supplied aggregate scores (sortScore..sustainScore, totalScore, grade, status)
// and lock/review fields are intentionally omitted so Zod strips them and the server computes them.
export const createFiveSAuditSchema = z.object({
  auditDate: dateStringSchema.optional(),
  areaId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  plantId: z.string().trim().max(64).optional(),
  area: z.string().trim().min(2, 'Shopfloor area is required').max(200),
  plantZone: z.string().trim().max(200).optional().default(''),
  auditor: z.string().trim().min(2).max(200).optional(),
  shift: z
    .enum(['Shift 1', 'Shift 2', 'Shift 3', 'General Shift'])
    .optional()
    .default('Shift 1'),
  auditType: z
    .enum(['Daily Gemba', 'Weekly Area Audit', 'Monthly Cross-Plant Audit'])
    .optional()
    .default('Weekly Area Audit'),
  remarks: z.string().trim().max(2000).optional().default(''),
  strengths: z.array(z.string().trim().min(1).max(500)).max(25).optional(),
  opportunities: z.array(z.string().trim().min(1).max(500)).max(25).optional(),
  checklist: z
    .array(fiveSChecklistItemSchema)
    .min(1, 'Scored 25-point checklist is required')
    .max(50),
  photoBefore: photoInputSchema,
  photoAfter: photoInputSchema,
});

export const updateFiveSAuditSchema = createFiveSAuditSchema.partial();

export const reviewFiveSAuditSchema = z.object({
  reviewNotes: z.string().trim().max(2000).optional().default(''),
  lock: z.boolean().optional().default(true),
});

const optionalBooleanQuery = z.preprocess((val) => {
  if (val === 'true' || val === true) return true;
  if (val === 'false' || val === false) return false;
  return val;
}, z.boolean().optional());

export const listFiveSAuditsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  plantId: z.string().trim().optional(),
  plant: z.string().trim().optional(),
  zoneId: z.string().trim().optional(),
  areaId: z.string().trim().optional(),
  area: z.string().trim().optional(),
  date: dateStringSchema.optional(),
  auditDate: dateStringSchema.optional(),
  dateFrom: dateStringSchema.optional(),
  dateTo: dateStringSchema.optional(),
  grade: z.enum(['A+', 'A', 'B', 'C']).optional(),
  status: z.enum(['Excellent', 'Good', 'Needs Improvement']).optional(),
  reviewStatus: z.enum(['Submitted', 'Reviewed', 'Locked']).optional(),
  isLocked: optionalBooleanQuery,
  auditor: z.string().trim().optional(),
  auditorUserId: z.string().trim().optional(),
  search: z.string().trim().optional(),
  sortBy: z
    .enum(['auditDate', 'totalScore', 'grade', 'area', 'auditNo', 'createdAt'])
    .optional()
    .default('auditDate'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

// ===================== 5S Red Tags (1S Seiri) =====================

export const RED_TAG_STATUSES = [
  'Tagged',
  'In Holding Area',
  'Approved for Disposal',
  'Disposed / Closed',
] as const;

export function normalizeRedTagStatusInputValue(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (trimmed === 'In Holding' || trimmed === 'Holding') {
    return 'In Holding Area';
  }
  if (trimmed === 'Disposed') {
    return 'Disposed / Closed';
  }
  return trimmed;
}

const redTagStatusEnum = z.preprocess(
  normalizeRedTagStatusInputValue,
  z.enum(RED_TAG_STATUSES)
);

// Client-forged tagNo, daysAged, and isOverdue are intentionally omitted (server-generated/computed)
export const createRedTagSchema = z
  .object({
    dateTagged: dateStringSchema.optional(),
    taggedDate: dateStringSchema.optional(),
    taggedBy: z.string().trim().max(200).optional(),
    itemDescription: z
      .string()
      .trim()
      .min(2, 'Item description is required')
      .max(2000),
    category: z.string().trim().min(1).max(100).optional(),
    itemCategory: z.string().trim().min(1).max(100).optional(),
    category5M: z.string().trim().max(64).optional(),
    redFlagType: z.string().trim().max(64).optional(),
    quantity: z
      .union([z.string().trim().min(1).max(100), z.coerce.number().min(0)])
      .optional(),
    unit: z.string().trim().max(32).optional(),
    areaId: z.string().trim().max(64).optional(),
    zoneId: z.string().trim().max(64).optional(),
    plantId: z.string().trim().max(64).optional(),
    areaFound: z.string().trim().max(200).optional(),
    area: z.string().trim().max(200).optional(),
    location: z.string().trim().max(200).optional(),
    locationFound: z.string().trim().max(200).optional(),
    holdingLocation: z.string().trim().max(200).optional(),
    plantName: z.string().trim().max(150).optional(),
    stationName: z.string().trim().max(150).optional(),
    reason: z.string().trim().min(1).max(1000).optional(),
    reasonForTagging: z.string().trim().min(1).max(1000).optional(),
    estimatedValueInr: z.coerce
      .number()
      .int()
      .min(0)
      .max(1_000_000_000)
      .optional()
      .default(0),
    actionRecommended: z.string().trim().min(1).max(150).optional(),
    proposedDisposal: z.string().trim().max(150).optional(),
    dispositionDeadline: dateStringSchema.optional(),
    disposalDeadline: dateStringSchema.optional(),
    dispositionApprovedBy: z.string().trim().max(200).optional(),
    disposedDate: z.union([dateStringSchema, z.literal('')]).optional(),
    dispositionNotes: z.string().trim().max(2000).optional(),
    status: redTagStatusEnum.optional().default('Tagged'),
    photoUrl: photoInputSchema,
    auditId: z.string().trim().max(64).optional(),
    sourceRedFlagId: z.string().trim().max(64).optional(),
    sourceRedFlagNo: z.string().trim().max(64).optional(),
  })
  .refine(
    (data) =>
      Boolean(
        data.areaFound ||
          data.area ||
          data.locationFound ||
          data.location ||
          data.holdingLocation
      ),
    { message: 'Area found is required', path: ['areaFound'] }
  );

export const createRedTagFromRedFlagSchema = z.object({
  redFlagId: z.string().trim().min(1, 'redFlagId is required').max(64),
  redFlagNo: z.string().trim().min(1, 'redFlagNo is required').max(64),
  description: z.string().trim().min(2).max(2000),
  category5M: z.string().trim().max(64).optional(),
  redFlagType: z.string().trim().max(64).optional(),
  redFlagSubType: z.string().trim().max(200).optional(),
  lineName: z.string().trim().max(200).optional(),
  stationName: z.string().trim().max(200).optional(),
  plantName: z.string().trim().max(200).optional(),
  suspectQtyQuarantined: z.coerce.number().int().min(1).max(1_000_000).default(1),
  quarantineLocation: z.string().trim().max(200).optional(),
  targetPersonName: z.string().trim().max(200).optional(),
  targetDate: dateStringSchema.optional(),
  photoUrl: photoInputSchema,
  estimatedValueInr: z.coerce.number().int().min(0).max(1_000_000_000).optional().default(0),
});

export const moveRedTagToHoldingSchema = z.object({
  holdingLocation: z.string().trim().max(200).optional(),
  dispositionDeadline: dateStringSchema.optional(),
  dispositionNotes: z.string().trim().max(2000).optional(),
});

export const approveRedTagDisposalSchema = z.object({
  dispositionApprovedBy: z.string().trim().min(2).max(200).optional(),
  actionRecommended: z.string().trim().min(1).max(150).optional(),
  dispositionDeadline: dateStringSchema.optional(),
  dispositionNotes: z.string().trim().max(2000).optional(),
});

export const disposeRedTagSchema = z.object({
  disposedDate: dateStringSchema,
  dispositionApprovedBy: z.string().trim().min(2).max(200).optional(),
  dispositionNotes: z.string().trim().max(2000).optional(),
});

export const updateRedTagSchema = z.object({
  itemDescription: z.string().trim().min(2).max(2000).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  quantity: z
    .union([z.string().trim().min(1).max(100), z.coerce.number().min(0)])
    .optional(),
  areaId: z.string().trim().max(64).optional(),
  areaFound: z.string().trim().min(1).max(200).optional(),
  holdingLocation: z.string().trim().max(200).optional(),
  reason: z.string().trim().min(1).max(1000).optional(),
  estimatedValueInr: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  actionRecommended: z.string().trim().min(1).max(150).optional(),
  dispositionDeadline: dateStringSchema.optional(),
  dispositionApprovedBy: z.string().trim().max(200).optional(),
  disposedDate: z.union([dateStringSchema, z.literal('')]).optional(),
  dispositionNotes: z.string().trim().max(2000).optional(),
  status: redTagStatusEnum.optional(),
  photoUrl: photoInputSchema,
});

export const listRedTagsQuerySchema = z.object({
  status: z.string().trim().optional(),
  category: z.string().trim().optional(),
  areaId: z.string().trim().optional(),
  overdue: optionalBooleanQuery,
  sourceRedFlagId: z.string().trim().optional(),
  auditId: z.string().trim().optional(),
  search: z.string().trim().optional(),
});

// ===================== 5S CAPA Actions =====================

export const createFiveSActionSchema = z.object({
  auditId: z.string().trim().max(64).optional().default(''),
  pillar: z.enum(['1S', '2S', '3S', '4S', '5S']).default('1S'),
  findingDescription: z
    .string()
    .trim()
    .min(2, 'Finding description is required')
    .max(2000),
  rootCause: z.string().trim().max(2000).optional().default(''),
  correctiveAction: z.string().trim().max(2000).optional().default(''),
  areaId: z.string().trim().max(64).optional(),
  area: z.string().trim().min(1).max(200).default('Shopfloor'),
  assignedTo: z.string().trim().min(1).max(200).optional(),
  targetDate: dateStringSchema.optional(),
  completedDate: z.union([dateStringSchema, z.literal('')]).optional().default(''),
  status: z
    .enum(['Open', 'In Progress', 'Verified Closed'])
    .optional()
    .default('Open'),
  priority: z
    .enum(['Critical', 'High', 'Medium', 'Low'])
    .optional()
    .default('High'),
  photoBefore: photoInputSchema,
  photoAfter: photoInputSchema,
  linkedKaizenId: z.string().trim().max(64).optional().default(''),
  verificationNotes: z.string().trim().max(1000).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const updateFiveSActionSchema = createFiveSActionSchema.partial();

export const startFiveSActionSchema = z.object({
  rootCause: z.string().trim().max(2000).optional(),
  correctiveAction: z.string().trim().max(2000).optional(),
  assignedTo: z.string().trim().min(1).max(200).optional(),
  targetDate: dateStringSchema.optional(),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const verifyFiveSActionSchema = z.object({
  completedDate: dateStringSchema.optional(),
  photoAfter: photoInputSchema,
  correctiveAction: z.string().trim().max(2000).optional(),
  verificationNotes: z.string().trim().max(1000).optional().default(''),
});

export const convertActionToKaizenSchema = z.object({
  title: z.string().trim().min(3).max(500).optional(),
  problemBefore: z.string().trim().max(2000).optional(),
  counterMeasureAfter: z.string().trim().max(2000).optional(),
  area: z.string().trim().min(2).max(200).optional(),
  minifactory: z.string().trim().max(100).optional(),
  location: z.string().trim().max(200).optional(),
  machine: z.string().trim().max(200).optional(),
  costSave: z.coerce.number().min(0).max(100000000).optional().default(0),
  benefits: z
    .object({
      p: z.boolean().optional(),
      q: z.boolean().optional(),
      c: z.boolean().optional(),
      d: z.boolean().optional(),
      s: z.boolean().optional(),
      m: z.boolean().optional(),
    })
    .optional(),
  ideaBy: z.string().trim().max(200).optional(),
  result: z.string().trim().max(1000).optional(),
  status: z.enum(['Pending', 'Approved']).optional(),
});

export const priorityParamSchema = z.object({
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
});

export const updatePrioritySlaSchema = z.object({
  slaDays: z.coerce.number().int().min(1).max(365),
  escalationDays: z.coerce.number().int().min(0).max(365).optional(),
  description: z.string().trim().max(200).optional(),
});

export const listFiveSActionsQuerySchema = z.object({
  pillar: z.enum(['1S', '2S', '3S', '4S', '5S']).optional(),
  status: z.enum(['Open', 'In Progress', 'Verified Closed']).optional(),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  auditId: z.string().trim().optional(),
  area: z.string().trim().optional(),
  overdue: optionalBooleanQuery,
  search: z.string().trim().optional(),
});

// ===================== 5S Source of Contamination (SOC) =====================

export const SOC_STATUSES = [
  'Open',
  'In Progress',
  'Escalated',
  'Eliminated',
] as const;

export const createSocLogSchema = z.object({
  dateFound: dateStringSchema.optional(),
  plantId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  areaId: z.string().trim().max(64).optional(),
  machineOrArea: z
    .string()
    .trim()
    .min(2, 'Machine or area is required')
    .max(200),
  contaminantType: z
    .enum([
      'Oil Leak / Drip',
      'Coolant Mist',
      'Metal Chips / Swarf',
      'Dust / Powder',
      'Water / Condensate',
      'Pneumatic Exhaust',
    ])
    .default('Oil Leak / Drip'),
  sourceDescription: z
    .string()
    .trim()
    .min(2, 'Source description is required')
    .max(2000),
  countermeasurePlanned: z.string().trim().max(2000).optional().default(''),
  owner: z.string().trim().min(1).max(200).optional(),
  targetDate: dateStringSchema.optional(),
  status: z.enum(SOC_STATUSES).optional().default('Open'),
  photoUrl: photoInputSchema,
});

export const updateSocLogSchema = createSocLogSchema.partial().extend({
  eliminatedDate: dateStringSchema.optional(),
  verificationNotes: z.string().trim().max(2000).optional(),
});

export const startSocSchema = z.object({
  countermeasurePlanned: z.string().trim().max(1000).optional(),
  owner: z.string().trim().min(2).max(200).optional(),
  targetDate: dateStringSchema.optional(),
  notes: z.string().trim().max(2000).optional(),
  photoUrl: photoInputSchema,
});

export const eliminateSocSchema = z.object({
  eliminatedDate: dateStringSchema.optional(),
  verificationNotes: z.string().trim().max(2000).optional(),
  countermeasurePlanned: z.string().trim().max(1000).optional(),
  photoUrl: photoInputSchema,
});

export const escalateSocSchema = z.object({
  targetType: z.enum(['CAPA', 'Kaizen']),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  title: z.string().trim().min(2).max(500).optional(),
  problemBefore: z.string().trim().max(2000).optional(),
  counterMeasureAfter: z.string().trim().max(2000).optional(),
  correctiveAction: z.string().trim().max(2000).optional(),
  costSave: z.coerce.number().int().min(0).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const listSocLogsQuerySchema = z.object({
  status: z.enum(SOC_STATUSES).optional(),
  contaminantType: z.string().trim().optional(),
  overdue: optionalBooleanQuery,
  plantId: z.string().trim().max(64).optional(),
  search: z.string().trim().max(200).optional(),
});

// ===================== 5S Checklist Template (25 Checkpoints) =====================

export const createChecklistTemplateSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Template id must be alphanumeric/hyphen/underscore')
    .optional(),
  sortOrder: z.coerce.number().int().min(1).max(200).optional(),
  pillar: z.enum(FIVE_S_PILLARS),
  checkpoint: z.string().trim().min(2).max(200),
  criteria: z.string().trim().min(2).max(1000),
  standard: z.string().trim().min(2).max(1000),
  weight: z.coerce.number().min(0.1).max(10).optional().default(1),
  isActive: z.boolean().optional().default(true),
});

export const updateChecklistTemplateSchema = createChecklistTemplateSchema
  .omit({ id: true })
  .partial();

export const listChecklistTemplateQuerySchema = z.object({
  includeInactive: optionalBooleanQuery,
  pillar: z.enum(FIVE_S_PILLARS).optional(),
});

// ===================== 5S Auto-CAPA Rules =====================

export const ASSIGNEE_ROLES = [
  'Operator',
  'Auditor',
  'Area Leader',
  '5S Champion',
  'Plant Head',
] as const;

export const createCapaRuleSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Rule id must be alphanumeric/hyphen/underscore')
    .optional(),
  scoreValue: z.coerce.number().int().min(1).max(2),
  pillar: z.enum(['1S', '2S', '3S', '4S', '5S']).nullable().optional().default(null),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  dueDays: z.coerce.number().int().min(1).max(365),
  defaultAssigneeRole: z.enum(ASSIGNEE_ROLES).optional().default('Area Leader'),
  isActive: z.boolean().optional().default(true),
});

export const updateCapaRuleSchema = createCapaRuleSchema
  .omit({ id: true })
  .partial();

export const listCapaRulesQuerySchema = z.object({
  includeInactive: optionalBooleanQuery,
});

// ===================== 5S Daily Gemba Routine (3S) =====================

export const GEMBA_SHIFTS = ['Shift 1', 'Shift 2', 'Shift 3'] as const;
export const GEMBA_SIGNOFF_STATUSES = ['Pending Co-Sign', 'Co-Signed'] as const;

export const createGembaTemplateSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Gemba template id must be alphanumeric/hyphen/underscore')
    .optional(),
  sortOrder: z.coerce.number().int().min(1).max(100).optional(),
  pillar: z.enum(FIVE_S_PILLARS).optional().default('3S-Shine'),
  task: z.string().trim().min(2, 'Routine task title is required').max(200),
  detail: z.string().trim().min(2, 'Routine task detail is required').max(2000),
  isActive: z.boolean().optional().default(true),
});

export const updateGembaTemplateSchema = createGembaTemplateSchema
  .omit({ id: true })
  .partial();

export const listGembaTemplateQuerySchema = z.object({
  includeInactive: optionalBooleanQuery,
  pillar: z.enum(FIVE_S_PILLARS).optional(),
});

export const gembaCheckedItemInputSchema = z.object({
  templateId: z.string().trim().min(1).max(32),
  task: z.string().trim().max(200).optional(),
  checked: z.boolean(),
  notes: z.string().trim().max(1000).optional(),
});

export const createGembaSignoffSchema = z.object({
  signoffDate: dateStringSchema.optional(),
  shift: z
    .enum(['Shift 1', 'Shift 2', 'Shift 3', 'General Shift'])
    .optional()
    .default('Shift 1'),
  plantId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  areaId: z.string().trim().max(64).optional(),
  zoneName: z.string().trim().max(200).optional().default(''),
  areaName: z.string().trim().max(200).optional().default(''),
  operatorName: z.string().trim().min(2).max(200).optional(),
  itemsChecked: z.union([
    z.array(gembaCheckedItemInputSchema),
    z.record(z.string(), z.boolean()),
  ]),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const cosignGembaSignoffSchema = z.object({
  supervisorNotes: z.string().trim().max(2000).optional().default(''),
});

export const listGembaSignoffsQuerySchema = z.object({
  signoffDate: dateStringSchema.optional(),
  dateFrom: dateStringSchema.optional(),
  dateTo: dateStringSchema.optional(),
  shift: z.string().trim().max(40).optional(),
  plantId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  areaId: z.string().trim().max(64).optional(),
  status: z.enum(GEMBA_SIGNOFF_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const missedGembaReportQuerySchema = z.object({
  date: dateStringSchema.optional(),
  dateFrom: dateStringSchema.optional(),
  dateTo: dateStringSchema.optional(),
  plantId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  shifts: z.string().trim().max(200).optional(),
});

// ===================== Phase 5 & 6: Analytics, Standards & Operations =====================

const yearMonthRegex = /^\d{4}-\d{2}$/;

export const dashboardQuerySchema = z.object({
  plantId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  dateFrom: dateStringSchema.optional(),
  dateTo: dateStringSchema.optional(),
});

export const radarQuerySchema = z.object({
  area: z.string().trim().max(200).optional(),
  areaId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  plantId: z.string().trim().max(64).optional(),
});

export const leaderboardQuerySchema = z.object({
  month: z
    .string()
    .trim()
    .regex(yearMonthRegex, 'month must be in YYYY-MM format')
    .optional(),
  plantId: z.string().trim().max(64).optional(),
});

export const presentationQuerySchema = z.object({
  month: z
    .string()
    .trim()
    .regex(yearMonthRegex, 'month must be in YYYY-MM format')
    .optional(),
  plantId: z.string().trim().max(64).optional(),
});

export const standardsQuerySchema = z.object({
  category: z.enum(['color', 'shadowboard', 'visualcontrol', 'opl']).optional(),
  includeInactive: optionalBooleanQuery,
});

export const scoreSuggestionsQuerySchema = z.object({
  area: z.string().trim().max(200).optional(),
  areaId: z.string().trim().max(64).optional(),
  zoneId: z.string().trim().max(64).optional(),
  plantId: z.string().trim().max(64).optional(),
});

export const notificationsQuerySchema = z.object({
  eventType: z.string().trim().max(60).optional(),
  entityType: z.enum(['CAPA', 'RED_TAG', 'SOC', 'GEMBA', 'SYSTEM']).optional(),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const schedulerRunSchema = z.object({
  autoEscalateOverdueSoc: z.boolean().optional().default(true),
  autoEscalateOverdueCapa: z.boolean().optional().default(true),
  webhookUrlOverride: z.string().trim().url().optional(),
});

export const webhookTestSchema = z.object({
  webhookUrlOverride: z.string().trim().url().optional(),
  message: z.string().trim().max(500).optional(),
});
