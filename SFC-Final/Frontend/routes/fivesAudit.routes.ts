import { Router, type Request } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import {
  ADMIN_ROLES,
  ALL_ROLES,
  AUDIT_ROLES,
  MANAGEMENT_ROLES,
  requireRoles,
} from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as fivesAuditService from '../services/fivesAudit.service';
import * as fivesAnalyticsService from '../services/fivesAnalytics.service';
import { generateAuditSheetPdf } from '../services/fivesAuditPdf.service';
import type { AuditListFilters } from '../repos/fivesAudit.repo';
import {
  createFiveSAuditSchema,
  listFiveSAuditsQuerySchema,
  reviewFiveSAuditSchema,
  scoreSuggestionsQuerySchema,
  updateFiveSAuditSchema,
} from '../validators/fives.schema';
import { idParamSchema } from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ query: listFiveSAuditsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (req as Request & { validatedQuery?: AuditListFilters })
      .validatedQuery;
    const result = await fivesAuditService.listAudits(q);
    sendSuccess(
      res,
      result.items,
      200,
      result.meta as unknown as Record<string, unknown>
    );
  })
);

router.get(
  '/score-suggestions',
  requireRoles(...ALL_ROLES),
  validate({ query: scoreSuggestionsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          area?: string;
          areaId?: string;
          zoneId?: string;
          plantId?: string;
        };
      }
    ).validatedQuery;
    const data = await fivesAnalyticsService.getChecklistScoreSuggestions(q);
    sendSuccess(res, data);
  })
);

router.get(
  '/:id/export/pdf',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const audit = await fivesAuditService.getAuditById(req.params.id);
    const { buffer, fileName } = generateAuditSheetPdf(audit);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.status(200).send(buffer);
  })
);

router.get(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const audit = await fivesAuditService.getAuditById(req.params.id);
    sendSuccess(res, audit);
  })
);

router.post(
  '/',
  requireRoles(...AUDIT_ROLES),
  validate({ body: createFiveSAuditSchema }),
  asyncHandler(async (req, res) => {
    const created = await fivesAuditService.createAudit(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.put(
  '/:id',
  requireRoles(...AUDIT_ROLES),
  validate({ params: idParamSchema, body: updateFiveSAuditSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesAuditService.updateAudit(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.patch(
  '/:id',
  requireRoles(...AUDIT_ROLES),
  validate({ params: idParamSchema, body: updateFiveSAuditSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesAuditService.updateAudit(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.post(
  '/:id/review',
  requireRoles(...MANAGEMENT_ROLES),
  validate({ params: idParamSchema, body: reviewFiveSAuditSchema }),
  asyncHandler(async (req, res) => {
    const reviewed = await fivesAuditService.reviewAudit(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, reviewed);
  })
);

router.delete(
  '/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const deleted = await fivesAuditService.deleteAudit(req.params.id);
    sendSuccess(res, deleted);
  })
);

export default router;
