import {
  pgSchema,
  varchar,
  text,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
  check,
  index,
  uniqueIndex,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const fivesSchema = pgSchema('fives');

export const ROLE_VALUES = [
  'Operator',
  'Auditor',
  'Area Leader',
  '5S Champion',
  'Plant Head',
] as const;

export type UserRole = (typeof ROLE_VALUES)[number];

export const userRoleEnum = fivesSchema.enum('user_role', ROLE_VALUES);

const noBase64Url = (constraintName: string, col: AnyPgColumn) =>
  check(
    constraintName,
    sql`${col} IS NULL OR (${col} NOT LIKE 'data:%' AND ${col} NOT LIKE '%base64,%')`
  );

// ===================== Master Data =====================

export const plants = fivesSchema.table(
  'plants',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    code: varchar('code', { length: 32 }).notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    city: varchar('city', { length: 100 }).notNull().default(''),
    state: varchar('state', { length: 100 }).notNull().default(''),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('plants_code_uidx').on(table.code)]
);

export const zones = fivesSchema.table(
  'zones',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    plantId: varchar('plant_id', { length: 64 })
      .notNull()
      .references(() => plants.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 50 }).notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    minifactory: varchar('minifactory', { length: 64 }).notNull().default(''),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('zones_code_uidx').on(table.code),
    index('zones_plant_idx').on(table.plantId),
  ]
);

export const areas = fivesSchema.table(
  'areas',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    plantId: varchar('plant_id', { length: 64 })
      .notNull()
      .references(() => plants.id, { onDelete: 'cascade' }),
    zoneId: varchar('zone_id', { length: 64 })
      .notNull()
      .references(() => zones.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    minifactory: varchar('minifactory', { length: 64 }).notNull().default(''),
    ownerName: varchar('owner_name', { length: 150 }).notNull().default(''),
    targetScorePct: integer('target_score_pct').notNull().default(85),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('areas_code_uidx').on(table.code),
    uniqueIndex('areas_name_uidx').on(table.name),
    index('areas_zone_idx').on(table.zoneId),
  ]
);

export const users = fivesSchema.table(
  'users',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    employeeCode: varchar('employee_code', { length: 50 }).notNull(),
    username: varchar('username', { length: 100 }).notNull(),
    fullName: varchar('full_name', { length: 150 }).notNull(),
    displayLabel: varchar('display_label', { length: 200 }).notNull(),
    email: varchar('email', { length: 200 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    role: userRoleEnum('role').notNull(),
    designation: varchar('designation', { length: 150 }).notNull().default(''),
    department: varchar('department', { length: 100 }).notNull().default(''),
    plantId: varchar('plant_id', { length: 64 }).references(() => plants.id, {
      onDelete: 'set null',
    }),
    zoneId: varchar('zone_id', { length: 64 }).references(() => zones.id, {
      onDelete: 'set null',
    }),
    areaId: varchar('area_id', { length: 64 }).references(() => areas.id, {
      onDelete: 'set null',
    }),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('users_employee_code_uidx').on(table.employeeCode),
    uniqueIndex('users_username_uidx').on(table.username),
    uniqueIndex('users_email_uidx').on(table.email),
    index('users_role_idx').on(table.role),
  ]
);

// ===================== Number Sequences & Media =====================

export const numberSequences = fivesSchema.table('number_sequences', {
  seqKey: varchar('seq_key', { length: 64 }).primaryKey(),
  prefix: varchar('prefix', { length: 24 }).notNull(),
  year: integer('year').notNull(),
  lastValue: integer('last_value').notNull().default(0),
  padding: integer('padding').notNull().default(3),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const mediaAssets = fivesSchema.table(
  'media_assets',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    storageDriver: varchar('storage_driver', { length: 20 }).notNull().default('disk'),
    module: varchar('module', { length: 50 }).notNull(),
    objectKey: varchar('object_key', { length: 500 }).notNull(),
    url: varchar('url', { length: 500 }).notNull(),
    originalName: varchar('original_name', { length: 255 }).notNull().default(''),
    mimeType: varchar('mime_type', { length: 100 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    uploadedByUserId: varchar('uploaded_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('media_assets_object_key_uidx').on(table.objectKey),
    noBase64Url('media_assets_url_no_base64', table.url),
  ]
);

// ===================== 5S Component Tables =====================

export const checklistTemplate = fivesSchema.table(
  'checklist_template',
  {
    id: varchar('id', { length: 32 }).primaryKey(),
    sortOrder: integer('sort_order').notNull(),
    pillar: varchar('pillar', { length: 40 }).notNull(),
    checkpoint: varchar('checkpoint', { length: 200 }).notNull(),
    criteria: text('criteria').notNull(),
    standard: text('standard').notNull(),
    weight: real('weight').notNull().default(1),
    isActive: boolean('is_active').notNull().default(true),
    updatedByUserId: varchar('updated_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('checklist_template_pillar_idx').on(table.pillar),
    index('checklist_template_active_sort_idx').on(table.isActive, table.sortOrder),
  ]
);

export const fiveSCapaRules = fivesSchema.table(
  'five_s_capa_rules',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    scoreValue: integer('score_value').notNull(),
    pillar: varchar('pillar', { length: 16 }),
    priority: varchar('priority', { length: 20 }).notNull(),
    dueDays: integer('due_days').notNull(),
    defaultAssigneeRole: userRoleEnum('default_assignee_role')
      .notNull()
      .default('Area Leader'),
    isActive: boolean('is_active').notNull().default(true),
    updatedByUserId: varchar('updated_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('five_s_capa_rules_score_pillar_idx').on(
      table.isActive,
      table.scoreValue,
      table.pillar
    ),
  ]
);

export const fiveSAudits = fivesSchema.table(
  'five_s_audits',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    auditNo: varchar('audit_no', { length: 32 }).notNull(),
    auditDate: varchar('audit_date', { length: 20 }).notNull(),
    plantId: varchar('plant_id', { length: 64 }).references(() => plants.id, {
      onDelete: 'set null',
    }),
    zoneId: varchar('zone_id', { length: 64 }).references(() => zones.id, {
      onDelete: 'set null',
    }),
    areaId: varchar('area_id', { length: 64 }).references(() => areas.id, {
      onDelete: 'set null',
    }),
    area: varchar('area', { length: 200 }).notNull(),
    plantZone: varchar('plant_zone', { length: 200 }).notNull().default(''),
    auditorUserId: varchar('auditor_user_id', { length: 64 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    auditor: varchar('auditor', { length: 200 }).notNull(),
    shift: varchar('shift', { length: 40 }).notNull().default('Shift 1'),
    auditType: varchar('audit_type', { length: 80 })
      .notNull()
      .default('Weekly Area Audit'),
    sortScore: real('sort_score').notNull(),
    setInOrderScore: real('set_in_order_score').notNull(),
    shineScore: real('shine_score').notNull(),
    standardizeScore: real('standardize_score').notNull(),
    sustainScore: real('sustain_score').notNull(),
    totalScore: integer('total_score').notNull(),
    grade: varchar('grade', { length: 10 }).notNull(),
    status: varchar('status', { length: 40 }).notNull(),
    reviewStatus: varchar('review_status', { length: 30 })
      .notNull()
      .default('Submitted'),
    isLocked: boolean('is_locked').notNull().default(false),
    reviewedByUserId: varchar('reviewed_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    reviewedBy: varchar('reviewed_by', { length: 200 }).notNull().default(''),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    lockedByUserId: varchar('locked_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    reviewNotes: text('review_notes').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    strengths: jsonb('strengths').$type<string[]>().notNull().default([]),
    opportunities: jsonb('opportunities').$type<string[]>().notNull().default([]),
    photoBefore: varchar('photo_before', { length: 500 }),
    photoAfter: varchar('photo_after', { length: 500 }),
    createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('five_s_audits_no_uidx').on(table.auditNo),
    index('five_s_audits_plant_idx').on(table.plantId),
    index('five_s_audits_area_idx').on(table.areaId),
    index('five_s_audits_date_idx').on(table.auditDate),
    index('five_s_audits_grade_idx').on(table.grade),
    index('five_s_audits_auditor_idx').on(table.auditorUserId),
    index('five_s_audits_locked_idx').on(table.isLocked),
    noBase64Url('five_s_audits_photo_before_no_base64', table.photoBefore),
    noBase64Url('five_s_audits_photo_after_no_base64', table.photoAfter),
  ]
);

export const fiveSAuditChecklistItems = fivesSchema.table(
  'five_s_audit_checklist_items',
  {
    id: varchar('id', { length: 96 }).primaryKey(),
    auditId: varchar('audit_id', { length: 64 })
      .notNull()
      .references(() => fiveSAudits.id, { onDelete: 'cascade' }),
    templateId: varchar('template_id', { length: 32 }).references(
      () => checklistTemplate.id,
      { onDelete: 'set null' }
    ),
    checkpointId: varchar('checkpoint_id', { length: 32 }).notNull(),
    sortOrder: integer('sort_order').notNull(),
    pillar: varchar('pillar', { length: 40 }).notNull(),
    checkpoint: varchar('checkpoint', { length: 200 }).notNull(),
    criteria: text('criteria').notNull(),
    standard: text('standard').notNull(),
    weight: real('weight').notNull().default(1),
    score: integer('score').notNull(),
    findingNotes: text('finding_notes').notNull().default(''),
    photoUrl: varchar('photo_url', { length: 500 }),
  },
  (table) => [
    index('five_s_checklist_audit_idx').on(table.auditId),
    index('five_s_checklist_template_idx').on(table.templateId),
    noBase64Url('five_s_checklist_photo_no_base64', table.photoUrl),
  ]
);

// Semantic aliases for Phase 1 Audit Engine
export const audit = fiveSAudits;
export const auditItem = fiveSAuditChecklistItems;

export const fiveSRedTags = fivesSchema.table(
  'five_s_red_tags',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    tagNo: varchar('tag_no', { length: 32 }).notNull(),
    dateTagged: varchar('date_tagged', { length: 20 }).notNull(),
    taggedByUserId: varchar('tagged_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    taggedBy: varchar('tagged_by', { length: 200 }).notNull(),
    itemDescription: text('item_description').notNull(),
    category: varchar('category', { length: 100 }).notNull(),
    quantity: varchar('quantity', { length: 100 }).notNull(),
    plantId: varchar('plant_id', { length: 64 }).references(() => plants.id, {
      onDelete: 'set null',
    }),
    zoneId: varchar('zone_id', { length: 64 }).references(() => zones.id, {
      onDelete: 'set null',
    }),
    areaId: varchar('area_id', { length: 64 }).references(() => areas.id, {
      onDelete: 'set null',
    }),
    areaFound: varchar('area_found', { length: 200 }).notNull(),
    reason: text('reason').notNull(),
    estimatedValueInr: integer('estimated_value_inr').notNull().default(0),
    actionRecommended: varchar('action_recommended', { length: 150 }).notNull(),
    dispositionDeadline: varchar('disposition_deadline', { length: 20 }).notNull(),
    dispositionApprovedBy: varchar('disposition_approved_by', { length: 200 })
      .notNull()
      .default(''),
    dispositionApprovedByUserId: varchar('disposition_approved_by_user_id', {
      length: 64,
    }).references(() => users.id, { onDelete: 'set null' }),
    disposedDate: varchar('disposed_date', { length: 20 }).notNull().default(''),
    dispositionNotes: text('disposition_notes').notNull().default(''),
    holdingLocation: varchar('holding_location', { length: 200 }).notNull().default(''),
    status: varchar('status', { length: 50 }).notNull(),
    photoUrl: varchar('photo_url', { length: 500 }),
    auditId: varchar('audit_id', { length: 64 }).references(() => fiveSAudits.id, {
      onDelete: 'set null',
    }),
    sourceRedFlagId: varchar('source_red_flag_id', { length: 64 }),
    sourceRedFlagNo: varchar('source_red_flag_no', { length: 64 }),
    createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('five_s_red_tags_no_uidx').on(table.tagNo),
    index('five_s_red_tags_status_idx').on(table.status),
    index('five_s_red_tags_source_rf_idx').on(table.sourceRedFlagId),
    index('five_s_red_tags_audit_idx').on(table.auditId),
    index('five_s_red_tags_date_status_idx').on(table.dateTagged, table.status),
    noBase64Url('five_s_red_tags_photo_no_base64', table.photoUrl),
  ]
);

export const fiveSPrioritySlas = fivesSchema.table('five_s_priority_slas', {
  priority: varchar('priority', { length: 20 }).primaryKey(),
  slaDays: integer('sla_days').notNull(),
  escalationDays: integer('escalation_days').notNull().default(1),
  description: varchar('description', { length: 200 }).notNull().default(''),
  updatedByUserId: varchar('updated_by_user_id', { length: 64 }).references(
    () => users.id,
    { onDelete: 'set null' }
  ),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const fiveSActions = fivesSchema.table(
  'five_s_actions',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    actionNo: varchar('action_no', { length: 32 }).notNull(),
    auditId: varchar('audit_id', { length: 64 }).references(() => fiveSAudits.id, {
      onDelete: 'set null',
    }),
    auditItemId: varchar('audit_item_id', { length: 96 }).references(
      () => fiveSAuditChecklistItems.id,
      { onDelete: 'set null' }
    ),
    checkpointId: varchar('checkpoint_id', { length: 32 }),
    pillar: varchar('pillar', { length: 10 }).notNull(),
    findingDescription: text('finding_description').notNull(),
    rootCause: text('root_cause').notNull().default(''),
    correctiveAction: text('corrective_action').notNull().default(''),
    plantId: varchar('plant_id', { length: 64 }).references(() => plants.id, {
      onDelete: 'set null',
    }),
    zoneId: varchar('zone_id', { length: 64 }).references(() => zones.id, {
      onDelete: 'set null',
    }),
    areaId: varchar('area_id', { length: 64 }).references(() => areas.id, {
      onDelete: 'set null',
    }),
    area: varchar('area', { length: 200 }).notNull(),
    assignedToUserId: varchar('assigned_to_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    assignedTo: varchar('assigned_to', { length: 200 }).notNull(),
    slaDueDays: integer('sla_due_days').notNull().default(7),
    targetDate: varchar('target_date', { length: 20 }).notNull(),
    completedDate: varchar('completed_date', { length: 20 }).notNull().default(''),
    inProgressAt: timestamp('in_progress_at', { withTimezone: true }),
    verifiedByUserId: varchar('verified_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    verificationNotes: text('verification_notes').notNull().default(''),
    status: varchar('status', { length: 40 }).notNull(),
    priority: varchar('priority', { length: 20 }).notNull(),
    photoBefore: varchar('photo_before', { length: 500 }),
    photoAfter: varchar('photo_after', { length: 500 }),
    linkedKaizenId: varchar('linked_kaizen_id', { length: 64 }).notNull().default(''),
    createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('five_s_actions_no_uidx').on(table.actionNo),
    index('five_s_actions_status_idx').on(table.status),
    index('five_s_actions_audit_idx').on(table.auditId),
    index('five_s_actions_target_status_idx').on(table.targetDate, table.status),
    noBase64Url('five_s_actions_photo_before_no_base64', table.photoBefore),
    noBase64Url('five_s_actions_photo_after_no_base64', table.photoAfter),
  ]
);

export const fiveSActionAuditLogs = fivesSchema.table(
  'five_s_action_audit_logs',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    actionId: varchar('action_id', { length: 64 })
      .notNull()
      .references(() => fiveSActions.id, { onDelete: 'cascade' }),
    eventType: varchar('event_type', { length: 40 }).notNull(),
    fromStatus: varchar('from_status', { length: 40 }),
    toStatus: varchar('to_status', { length: 40 }),
    changedByUserId: varchar('changed_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    changedBy: varchar('changed_by', { length: 200 }).notNull(),
    changedByRole: varchar('changed_by_role', { length: 50 }).notNull(),
    changes: jsonb('changes')
      .$type<Record<string, { from: unknown; to: unknown }>>()
      .notNull()
      .default({}),
    notes: text('notes').notNull().default(''),
    changedAt: timestamp('changed_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('five_s_action_audit_logs_action_idx').on(
      table.actionId,
      table.changedAt
    ),
  ]
);

export const fiveSSocLogs = fivesSchema.table(
  'five_s_soc_logs',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    socNo: varchar('soc_no', { length: 32 }).notNull(),
    dateFound: varchar('date_found', { length: 20 }).notNull(),
    plantId: varchar('plant_id', { length: 64 }).references(() => plants.id, {
      onDelete: 'set null',
    }),
    zoneId: varchar('zone_id', { length: 64 }).references(() => zones.id, {
      onDelete: 'set null',
    }),
    areaId: varchar('area_id', { length: 64 }).references(() => areas.id, {
      onDelete: 'set null',
    }),
    machineOrArea: varchar('machine_or_area', { length: 200 }).notNull(),
    contaminantType: varchar('contaminant_type', { length: 80 }).notNull(),
    sourceDescription: text('source_description').notNull(),
    countermeasurePlanned: text('countermeasure_planned').notNull().default(''),
    ownerUserId: varchar('owner_user_id', { length: 64 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    owner: varchar('owner', { length: 200 }).notNull(),
    targetDate: varchar('target_date', { length: 20 }).notNull(),
    status: varchar('status', { length: 30 }).notNull(),
    inProgressAt: timestamp('in_progress_at', { withTimezone: true }),
    eliminatedDate: varchar('eliminated_date', { length: 20 }).notNull().default(''),
    verifiedByUserId: varchar('verified_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    verificationNotes: text('verification_notes').notNull().default(''),
    escalatedAt: timestamp('escalated_at', { withTimezone: true }),
    escalatedByUserId: varchar('escalated_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    escalationType: varchar('escalation_type', { length: 20 }).notNull().default(''),
    linkedCapaId: varchar('linked_capa_id', { length: 64 }).references(
      () => fiveSActions.id,
      { onDelete: 'set null' }
    ),
    linkedKaizenId: varchar('linked_kaizen_id', { length: 64 }).references(
      (): AnyPgColumn => kaizens.id,
      { onDelete: 'set null' }
    ),
    photoUrl: varchar('photo_url', { length: 500 }),
    createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('five_s_soc_logs_no_uidx').on(table.socNo),
    index('five_s_soc_logs_status_idx').on(table.status),
    index('five_s_soc_logs_target_status_idx').on(table.targetDate, table.status),
    noBase64Url('five_s_soc_photo_no_base64', table.photoUrl),
  ]
);

export const gembaTemplate = fivesSchema.table(
  'gemba_template',
  {
    id: varchar('id', { length: 32 }).primaryKey(),
    sortOrder: integer('sort_order').notNull(),
    pillar: varchar('pillar', { length: 32 }).notNull().default('3S-Shine'),
    task: varchar('task', { length: 200 }).notNull(),
    detail: text('detail').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    updatedByUserId: varchar('updated_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('gemba_template_active_sort_idx').on(table.isActive, table.sortOrder),
  ]
);

export const gembaSignoff = fivesSchema.table(
  'gemba_signoff',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    signoffNo: varchar('signoff_no', { length: 32 }).notNull(),
    signoffDate: varchar('signoff_date', { length: 20 }).notNull(),
    shift: varchar('shift', { length: 40 }).notNull(),
    plantId: varchar('plant_id', { length: 64 }).references(() => plants.id, {
      onDelete: 'set null',
    }),
    zoneId: varchar('zone_id', { length: 64 }).references(() => zones.id, {
      onDelete: 'set null',
    }),
    areaId: varchar('area_id', { length: 64 }).references(() => areas.id, {
      onDelete: 'set null',
    }),
    zoneName: varchar('zone_name', { length: 200 }).notNull().default(''),
    areaName: varchar('area_name', { length: 200 }).notNull().default(''),
    operatorUserId: varchar('operator_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    operatorName: varchar('operator_name', { length: 200 }).notNull(),
    itemsChecked: jsonb('items_checked')
      .$type<Array<{ templateId: string; task: string; checked: boolean; notes?: string }>>()
      .notNull()
      .default([]),
    allItemsChecked: boolean('all_items_checked').notNull().default(false),
    notes: text('notes').notNull().default(''),
    status: varchar('status', { length: 40 }).notNull().default('Pending Co-Sign'),
    signedOffAt: timestamp('signed_off_at', { withTimezone: true }).defaultNow().notNull(),
    supervisorUserId: varchar('supervisor_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    supervisorName: varchar('supervisor_name', { length: 200 }).notNull().default(''),
    supervisorCosignedAt: timestamp('supervisor_cosigned_at', { withTimezone: true }),
    supervisorNotes: text('supervisor_notes').notNull().default(''),
    createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('gemba_signoff_no_uidx').on(table.signoffNo),
    index('gemba_signoff_date_zone_shift_idx').on(
      table.signoffDate,
      table.zoneId,
      table.shift
    ),
    index('gemba_signoff_status_idx').on(table.status),
  ]
);

// ===================== Supporting Modules Migrated From server.ts =====================

export const kaizens = fivesSchema.table(
  'kaizens',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    srNo: varchar('sr_no', { length: 32 }).notNull(),
    month: varchar('month', { length: 30 }).notNull(),
    suggestionDate: varchar('suggestion_date', { length: 20 }).notNull(),
    title: varchar('title', { length: 500 }).notNull(),
    problemBefore: text('problem_before').notNull().default(''),
    counterMeasureAfter: text('counter_measure_after').notNull().default(''),
    area: varchar('area', { length: 200 }).notNull().default(''),
    minifactory: varchar('minifactory', { length: 100 }).notNull().default(''),
    location: varchar('location', { length: 200 }).notNull().default(''),
    machine: varchar('machine', { length: 200 }).notNull().default(''),
    closingTargetDate: varchar('closing_target_date', { length: 20 }).notNull().default(''),
    implementedDate: varchar('implemented_date', { length: 20 }).notNull().default(''),
    costSave: integer('cost_save').notNull().default(0),
    benefits: jsonb('benefits')
      .$type<{ p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean }>()
      .notNull()
      .default({ p: false, q: false, c: false, d: false, s: false, m: false }),
    ideaBy: varchar('idea_by', { length: 200 }).notNull().default(''),
    implementedBy: varchar('implemented_by', { length: 200 }).notNull().default(''),
    preparedBy: varchar('prepared_by', { length: 200 }).notNull().default(''),
    approvedBy: varchar('approved_by', { length: 200 }).notNull().default(''),
    verifiedBy: varchar('verified_by', { length: 200 }).notNull().default(''),
    status: varchar('status', { length: 40 }).notNull().default('Pending'),
    classification: varchar('classification', { length: 40 }).notNull().default('Pending'),
    remark: text('remark').notNull().default(''),
    photoBefore: varchar('photo_before', { length: 500 }),
    photoAfter: varchar('photo_after', { length: 500 }),
    result: text('result').notNull().default(''),
    impactAssessment: jsonb('impact_assessment').$type<Record<string, unknown> | null>(),
    cftVotes: jsonb('cft_votes').$type<Array<{ voterName: string; rank: 1 | 2 | 3 }> | null>(),
    plantId: varchar('plant_id', { length: 64 }).references(() => plants.id, {
      onDelete: 'set null',
    }),
    areaId: varchar('area_id', { length: 64 }).references(() => areas.id, {
      onDelete: 'set null',
    }),
    createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('kaizens_sr_no_uidx').on(table.srNo),
    index('kaizens_status_idx').on(table.status),
    noBase64Url('kaizens_photo_before_no_base64', table.photoBefore),
    noBase64Url('kaizens_photo_after_no_base64', table.photoAfter),
  ]
);

export const impactActions = fivesSchema.table('impact_actions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  kaizenSrNo: varchar('kaizen_sr_no', { length: 64 }).notNull(),
  kaizenTitle: varchar('kaizen_title', { length: 500 }).notNull(),
  department: varchar('department', { length: 100 }).notNull(),
  category: varchar('category', { length: 80 }).notNull(),
  impactDescription: text('impact_description').notNull(),
  assignedOwner: varchar('assigned_owner', { length: 200 }).notNull(),
  targetDate: varchar('target_date', { length: 20 }).notNull(),
  status: varchar('status', { length: 40 }).notNull().default('Open'),
  actionTaken: text('action_taken').notNull().default(''),
  closedDate: varchar('closed_date', { length: 20 }).notNull().default(''),
  verifiedBy: varchar('verified_by', { length: 200 }).notNull().default(''),
  createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
    () => users.id,
    { onDelete: 'set null' }
  ),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const safetyIncidents = fivesSchema.table('safety_incidents', {
  id: varchar('id', { length: 64 }).primaryKey(),
  incidentNo: varchar('incident_no', { length: 32 }).notNull(),
  incidentDate: varchar('incident_date', { length: 20 }).notNull(),
  type: varchar('type', { length: 80 }).notNull(),
  area: varchar('area', { length: 200 }).notNull(),
  description: text('description').notNull(),
  reportedBy: varchar('reported_by', { length: 200 }).notNull(),
  immediateAction: text('immediate_action').notNull().default(''),
  status: varchar('status', { length: 30 }).notNull().default('Open'),
  targetDate: varchar('target_date', { length: 20 }).notNull().default(''),
  closedDate: varchar('closed_date', { length: 20 }).notNull().default(''),
  createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
    () => users.id,
    { onDelete: 'set null' }
  ),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const ppsrReports = fivesSchema.table(
  'ppsr_reports',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    ppsrNo: varchar('ppsr_no', { length: 32 }).notNull(),
    title: varchar('title', { length: 500 }).notNull(),
    problemStatement: text('problem_statement').notNull().default(''),
    rootCauseAnalysis: text('root_cause_analysis').notNull().default(''),
    containmentAction: text('containment_action').notNull().default(''),
    permanentCorrectiveAction: text('permanent_corrective_action').notNull().default(''),
    validationCheck: text('validation_check').notNull().default(''),
    status: varchar('status', { length: 40 }).notNull().default('Open'),
    targetDate: varchar('target_date', { length: 20 }).notNull().default(''),
    leadOwner: varchar('lead_owner', { length: 200 }).notNull().default(''),
    sketchPhoto: varchar('sketch_photo', { length: 500 }),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('ppsr_reports_no_uidx').on(table.ppsrNo),
    noBase64Url('ppsr_sketch_photo_no_base64', table.sketchPhoto),
  ]
);

export const ppsrMeetings = fivesSchema.table('ppsr_meetings', {
  id: varchar('id', { length: 64 }).primaryKey(),
  meetingDate: varchar('meeting_date', { length: 20 }).notNull(),
  chairperson: varchar('chairperson', { length: 200 }).notNull(),
  attendees: text('attendees').notNull().default(''),
  keyDiscussionPoints: text('key_discussion_points').notNull().default(''),
  discussedPpsrIds: jsonb('discussed_ppsr_ids').$type<string[]>().notNull().default([]),
  nextReviewDate: varchar('next_review_date', { length: 20 }).notNull().default(''),
  createdByUserId: varchar('created_by_user_id', { length: 64 }).references(
    () => users.id,
    { onDelete: 'set null' }
  ),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// ===================== Phase 5 & 6: Standards Guide & Hardening =====================

export const fiveSStandards = fivesSchema.table(
  'five_s_standards',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    category: varchar('category', { length: 40 }).notNull(),
    code: varchar('code', { length: 40 }).notNull().default(''),
    pillar: varchar('pillar', { length: 32 }).notNull().default(''),
    title: varchar('title', { length: 200 }).notNull(),
    subtitle: varchar('subtitle', { length: 200 }).notNull().default(''),
    summary: text('summary').notNull().default(''),
    rule: text('rule').notNull().default(''),
    colorHex: varchar('color_hex', { length: 32 }).notNull().default(''),
    visualMeta: jsonb('visual_meta').$type<Record<string, unknown>>().notNull().default({}),
    sortOrder: integer('sort_order').notNull().default(1),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('five_s_standards_category_sort_idx').on(table.category, table.sortOrder),
  ]
);

export const fiveSNotifications = fivesSchema.table(
  'five_s_notifications',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    eventType: varchar('event_type', { length: 60 }).notNull(),
    entityType: varchar('entity_type', { length: 40 }).notNull(),
    entityId: varchar('entity_id', { length: 64 }).notNull().default(''),
    entityRef: varchar('entity_ref', { length: 64 }).notNull().default(''),
    severity: varchar('severity', { length: 20 }).notNull().default('warning'),
    title: varchar('title', { length: 250 }).notNull(),
    message: text('message').notNull(),
    recipientRole: varchar('recipient_role', { length: 60 }).notNull().default(''),
    recipientUserId: varchar('recipient_user_id', { length: 64 }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    deliveryChannel: varchar('delivery_channel', { length: 40 }).notNull().default('internal'),
    deliveryStatus: varchar('delivery_status', { length: 30 }).notNull().default('Logged'),
    webhookUrl: varchar('webhook_url', { length: 500 }).notNull().default(''),
    responseStatus: integer('response_status'),
    errorMessage: text('error_message').notNull().default(''),
    dedupeKey: varchar('dedupe_key', { length: 140 }).notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    triggeredBy: varchar('triggered_by', { length: 80 }).notNull().default('scheduler'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('five_s_notifications_dedupe_uidx').on(table.dedupeKey),
    index('five_s_notifications_event_idx').on(table.eventType, table.createdAt),
    index('five_s_notifications_entity_idx').on(table.entityType, table.entityId),
  ]
);
